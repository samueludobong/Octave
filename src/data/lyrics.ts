import { File } from 'expo-file-system';

import { getLyricsFolder } from '@/data/library-storage';
import { UNKNOWN_ARTIST, type StoredTrack } from '@/data/tracks';
import { cleanArtist, stripExtras, stripVideoWords, withoutArtist } from '@/utils/clean-name';
import {
  carryStarts,
  dropOpeningNote,
  getWords,
  splitWords,
  type LyricLine,
} from '@/utils/lyric-lines';
import { parseLrc } from '@/utils/parse-lrc';

const API = 'https://lrclib.net/api';
const TIMEOUT_MS = 15_000;
/** How far a recording's length can be from the song's before the timing can't be trusted. */
const MAX_DURATION_GAP = 2;
/** LRCLIB keeps growing, so songs it didn't have are looked up again after a week. */
const RECHECK_MS = 7 * 24 * 60 * 60 * 1000;
/** Adjusting the timing changes it many times a second, so it's written once it settles. */
const WRITE_DELAY_MS = 300;

export type Lyrics = {
  /** Lines with their timing, or null without any. */
  lines: LyricLine[] | null;
  /** Untimed text, kept only when there are no timed lines. */
  plain: string | null;
};

/** Lines timed in Sync Studio before it was left, to go on from later. */
type SyncProgress = {
  /** Every row as it was then, since the words can be edited in between. */
  words: string[];
  /** Start of each row timed so far, in order. */
  marks: number[];
};

/** As saved in the lyrics folder. Neither kind means LRCLIB had none when checked. */
export type SavedLyrics = Lyrics & {
  /** When these lyrics were saved. Adjusting their timing doesn't change it. */
  checkedAt: number;
  /** Seconds to add to every line, such as when a video starts before the song does. */
  offset?: number;
  /** What was looked up. Missing on ones picked by hand and in older files. */
  searchedAs?: string;
  /** Written or synced in the app, so they can't be found again once they're replaced. */
  isHandmade?: boolean;
  progress?: SyncProgress;
};

type Details = Pick<SavedLyrics, 'searchedAs' | 'offset' | 'isHandmade' | 'progress'>;

const NO_LYRICS: Lyrics = { lines: null, plain: null };

type LrclibRecord = {
  id: number;
  trackName: string;
  artistName: string;
  albumName: string | null;
  duration: number;
  syncedLyrics: string | null;
  plainLyrics: string | null;
};

export type LyricsMatch = {
  id: number;
  title: string;
  artist: string;
  album: string | null;
  durationSeconds: number;
  lyrics: Lyrics;
};

const saved = new Map<string, SavedLyrics | null>();
/** Automatic lookups in progress, by song. */
const pending = new Map<string, symbol>();
const writes = new Map<string, ReturnType<typeof setTimeout>>();
const listeners = new Set<() => void>();

const getLyricsFile = (id: string) => new File(getLyricsFolder(), `${id}.json`);

function readSaved(id: string) {
  const known = saved.get(id);
  if (known !== undefined) return known;
  let lyrics: SavedLyrics | null = null;
  try {
    const file = getLyricsFile(id);
    if (file.exists) {
      const entry: SavedLyrics = JSON.parse(file.textSync());
      lyrics = { ...entry, lines: entry.lines && dropOpeningNote(entry.lines) };
    }
  } catch (error) {
    console.warn('Could not read lyrics', error);
  }
  saved.set(id, lyrics);
  return lyrics;
}

async function request<T>(path: string, params: Record<string, string>): Promise<T | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`${API}/${path}?${new URLSearchParams(params)}`, {
      signal: controller.signal,
    });
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`LRCLIB answered ${response.status}`);
    return await response.json();
  } finally {
    clearTimeout(timeout);
  }
}

/** A song's name and artist as lyrics are likely to be listed. Null artist when it isn't known. */
export function getSearchNames({ title, artist }: Pick<StoredTrack, 'title' | 'artist'>) {
  if (artist === UNKNOWN_ARTIST) return { title: stripVideoWords(title), artist: null };
  const name = cleanArtist(artist);
  return { title: withoutArtist(stripVideoWords(title), name), artist: name };
}

/** What to fill in when searching for a song's lyrics by hand. */
export function suggestSearch(track: Pick<StoredTrack, 'title' | 'artist'>) {
  const { title, artist } = getSearchNames(track);
  return artist ? `${stripExtras(title)} ${stripExtras(artist)}` : stripExtras(title);
}

function normalize(name: string) {
  return stripExtras(name)
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

function isSameArtist(a: string, b: string) {
  const [first, second] = [` ${normalize(a)} `, ` ${normalize(b)} `];
  return first.includes(second) || second.includes(first);
}

function toLyrics(record: LrclibRecord): Lyrics {
  const lines = record.syncedLyrics ? parseLrc(record.syncedLyrics) : [];
  if (lines.length > 0) return { lines, plain: null };
  return { lines: null, plain: record.plainLyrics?.trim() || null };
}

/** Synced lyrics if there are any, otherwise plain ones. */
async function fetchLyrics(track: StoredTrack) {
  const { album, durationSeconds } = track;
  const { title, artist } = getSearchNames(track);
  // A title alone would often match a different song.
  if (!artist) return NO_LYRICS;

  const exact = await request<LrclibRecord>('get', {
    track_name: title,
    artist_name: artist,
    ...(album && { album_name: album }),
    duration: String(Math.round(durationSeconds)),
  });
  const exactLyrics = exact ? toLyrics(exact) : NO_LYRICS;
  if (exactLyrics.lines) return exactLyrics;

  const results = await request<LrclibRecord[]>('search', {
    track_name: stripExtras(title),
    artist_name: stripExtras(artist),
  });
  const gap = (record: LrclibRecord) => Math.abs(record.duration - durationSeconds);
  const matches = (results ?? [])
    .filter(
      (record) =>
        isSameLength(record.duration, durationSeconds) &&
        normalize(record.trackName) === normalize(title) &&
        isSameArtist(record.artistName, artist)
    )
    .sort((a, b) => gap(a) - gap(b))
    .map(toLyrics);
  return (
    matches.find(({ lines }) => lines) ??
    [exactLyrics, ...matches].find(({ plain }) => plain) ??
    NO_LYRICS
  );
}

/** What's saved for a song. Null when it hasn't been looked up yet. */
export const readLyrics = readSaved;

/** Calls back whenever any song's lyrics change. Returns a function that stops it. */
export function subscribeToLyrics(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function setSaved(id: string, entry: SavedLyrics) {
  saved.set(id, entry);
  listeners.forEach((listener) => listener());
}

function writeLyrics(id: string) {
  const entry = saved.get(id);
  // Deleted in the meantime.
  if (!entry) return;
  try {
    getLyricsFile(id).writeSync(JSON.stringify(entry));
  } catch (error) {
    console.warn('Could not save lyrics', error);
  }
}

function saveLyrics(id: string, lyrics: Lyrics, details: Details) {
  const { lines, plain } = lyrics;
  // Progress outlives a change of words, which is often why Sync Studio was left.
  const progress = readSaved(id)?.progress;
  setSaved(id, { lines, plain, checkedAt: Date.now(), progress, ...details });
  writeLyrics(id);
}

/**
 * Looks up a song's lyrics and saves them, unless that's been done before.
 * Failed requests, such as when offline, aren't saved, so the next call tries again.
 */
export async function loadLyrics(track: StoredTrack) {
  const { id } = track;
  const known = readSaved(id);
  // Files from before plain lyrics were kept don't say whether there are any.
  const isComplete = known && (known.lines || known.plain !== undefined);
  const searchedAs = suggestSearch(track);
  // A better guess at the song's name is worth another try right away.
  const isFresh =
    known &&
    (known.lines ||
      known.plain ||
      (known.searchedAs === searchedAs && Date.now() - known.checkedAt < RECHECK_MS));
  if (isComplete && isFresh) return;
  if (pending.has(id)) return;

  const lookup = Symbol(id);
  pending.set(id, lookup);
  try {
    const lyrics = await fetchLyrics(track);
    // Deleting the song or choosing lyrics by hand cancels the lookup.
    if (pending.get(id) === lookup) saveLyrics(id, lyrics, { searchedAs });
  } catch (error) {
    console.log('Could not get lyrics', error);
  } finally {
    if (pending.get(id) === lookup) pending.delete(id);
  }
}

/** Lyrics matching a free-text search, as found on LRCLIB. */
export async function searchLyrics(query: string): Promise<LyricsMatch[]> {
  const records = (await request<LrclibRecord[]>('search', { q: query })) ?? [];
  const seen = new Set<string>();
  return records.flatMap((record) => {
    const { id, trackName, artistName, albumName, duration } = record;
    const lyrics = toLyrics(record);
    // The same lyrics are often uploaded many times over.
    const key = JSON.stringify([trackName, artistName, Math.round(duration), lyrics]).toLowerCase();
    if ((!lyrics.lines && !lyrics.plain) || seen.has(key)) return [];
    seen.add(key);
    return [
      { id, title: trackName, artist: artistName, album: albumName, durationSeconds: duration, lyrics },
    ];
  });
}

/** Whether lyrics were timed to a recording about as long as this one. */
export function isSameLength(a: number, b: number) {
  return Math.abs(a - b) <= MAX_DURATION_GAP;
}

/**
 * Uses lyrics that were picked, uploaded or written by hand, in place of any others.
 * They aren't looked up again after this.
 */
export function chooseLyrics(id: string, lyrics: Lyrics, details: Details = {}) {
  pending.delete(id);
  saveLyrics(id, lyrics, details);
}

/** Sets how much later than their own timing the lyrics come, in seconds. */
export function setLyricsOffset(id: string, offset: number) {
  const known = readSaved(id);
  if (!known?.lines) return;
  setSaved(id, { ...known, offset });
  clearTimeout(writes.get(id));
  writes.set(
    id,
    setTimeout(() => writeLyrics(id), WRITE_DELAY_MS)
  );
}

/** The words of any lyrics, one line per row. */
export function getText(lyrics: Lyrics | null) {
  return lyrics?.lines ? getWords(lyrics.lines) : (lyrics?.plain ?? '');
}

/** The rows to time in Sync Studio, and the starts of those that were timed before it was left. */
export function getSyncState(lyrics: SavedLyrics | null) {
  const words = splitWords(getText(lyrics));
  const progress = lyrics?.progress;
  const marks = progress ? carryStarts(progress.words, progress.marks, words) : null;
  return { words, marks: marks ?? [] };
}

/** Remembers how far Sync Studio got. The lyrics themselves stay as they are. */
export function saveSyncProgress(id: string, progress: SyncProgress) {
  const known = readSaved(id);
  if (!known) return;
  setSaved(id, { ...known, progress: progress.marks.length > 0 ? progress : undefined });
  writeLyrics(id);
}

export function deleteLyrics(id: string) {
  pending.delete(id);
  saved.delete(id);
  try {
    const file = getLyricsFile(id);
    if (file.exists) file.delete();
  } catch (error) {
    console.warn('Could not delete lyrics', error);
  }
}
