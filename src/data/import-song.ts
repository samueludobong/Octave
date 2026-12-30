import { File } from 'expo-file-system';
import { parseBuffer, selectCover, type IPicture } from 'music-metadata';
import { decodeAudioData, getAudioDuration, type AudioBuffer } from 'react-native-audio-api';

import { OctaveVideo } from '../../modules/octave-video';

import { getGlow } from '@/data/covers';
import { DEFAULT_COVER } from '@/data/default-covers';
import { getCoversFolder, getSongsFolder, getVideosFolder } from '@/data/library-storage';
import { UNKNOWN_ARTIST, type StoredTrack } from '@/data/tracks';

/** Songs are played from memory, about 23 MB a minute, so very long ones could crash the app. */
const MAX_MINUTES = 20;
/** Tags are read with the whole file in memory. Bigger ones are uncompressed and rarely have any. */
const MAX_TAGGED_BYTES = 80 * 1024 * 1024;

const WAVEFORM_BARS = 22;
/** Plenty to measure loudness, and quick to decode. */
const WAVEFORM_SAMPLE_RATE = 8000;
const SAMPLES_PER_BAR = 4000;

export class SongTooLongError extends Error {
  constructor() {
    super(`Longer than ${MAX_MINUTES} minutes`);
  }
}

function getWaveform(audio: AudioBuffer) {
  const samples = audio.getChannelData(0);
  const barLength = samples.length / WAVEFORM_BARS;
  const step = Math.max(Math.floor(barLength / SAMPLES_PER_BAR), 1);
  const bars = Array.from({ length: WAVEFORM_BARS }, (_, bar) => {
    let sum = 0;
    let count = 0;
    for (let i = Math.floor(bar * barLength); i < (bar + 1) * barLength; i += step) {
      sum += (samples[i] ?? 0) ** 2;
      count += 1;
    }
    return Math.sqrt(sum / Math.max(count, 1));
  });
  const loudest = Math.max(...bars);
  return bars.map((bar) => (loudest > 0 ? Number((bar / loudest).toFixed(2)) : 0));
}

/** An empty ID3 tag, the kind MP3s start with. */
const EMPTY_TAG = new Uint8Array([0x49, 0x44, 0x33, 4, 0, 0, 0, 0, 0, 0]);
const NO_AUDIO = new Uint8Array(64);
const TAGGED_TYPES = ['audio/mpeg', 'audio/mp4', 'audio/flac', 'audio/wav', 'audio/aiff', 'audio/ogg'];

/**
 * The tag reader loads each format the first time it's needed. Development builds fetch that from
 * the dev server, so without this, imports lose their artist and cover once it's out of reach.
 */
export async function preloadTagReaders() {
  // There's nothing to read in these, but each one makes its format load.
  await parseBuffer(EMPTY_TAG, { mimeType: 'audio/mpeg' }).catch(() => null);
  for (const mimeType of TAGGED_TYPES) {
    await parseBuffer(NO_AUDIO, { mimeType }).catch(() => null);
  }
}

async function readTags(file: File) {
  if (file.size > MAX_TAGGED_BYTES) return null;
  try {
    const { common } = await parseBuffer(await file.bytes(), { path: file.name });
    return common;
  } catch (error) {
    // Untagged or unusual files still play, so fall back to the file name.
    console.warn(`Couldn't read the tags of ${file.name}`, error);
    return null;
  }
}

/** Reads "Artist - Title", the usual way to name music files. */
function parseFileName(name: string) {
  const base = name.replace(/\.[^.]+$/, '').replace(/_/g, ' ').trim();
  const [artist, ...title] = base.split(/\s+[-–]\s+/);
  return title.length > 0 ? { artist, title: title.join(' - ') } : { title: base };
}

function saveCover(id: string, picture: IPicture) {
  const file = new File(getCoversFolder(), `${id}.${picture.format.includes('png') ? 'png' : 'jpg'}`);
  file.writeSync(picture.data);
  return file;
}

const VIDEO_EXTENSIONS = ['.mp4', '.mov', '.m4v', '.3gp'];

export function isVideo(file: File) {
  return VIDEO_EXTENSIONS.includes(file.extension.toLowerCase()) || file.type.startsWith('video/');
}

/** Copies a video into the library and puts its sound in a file of its own. */
async function splitVideo(id: string, source: File) {
  if (!OctaveVideo) throw new Error('Videos aren’t supported on this platform');
  const video = new File(getVideosFolder(), `${id}${source.extension.toLowerCase()}`);
  const audio = new File(getSongsFolder(), `${id}.m4a`);
  const still = new File(getCoversFolder(), `${id}.jpg`);
  await source.copy(video);
  const { width, height, hasCover } = await OctaveVideo.splitVideo(video.uri, audio.uri, still.uri);
  if (width > 0) {
    return { audio, video: { file: video.name, width, height }, still: hasCover ? still : null };
  }
  // Some video files only hold sound.
  video.delete();
  return { audio, video: undefined, still: null };
}

function deleteFilesOf(id: string) {
  for (const folder of [getSongsFolder(), getVideosFolder(), getCoversFolder()]) {
    for (const entry of folder.list()) {
      if (entry instanceof File && entry.name.startsWith(id)) entry.delete();
    }
  }
}

/**
 * Copies a picked file into the library and reads what it can from it. Videos are kept next to a
 * sound-only version, which is what plays. Throws if it won't play.
 */
export async function importSong(source: File): Promise<StoredTrack> {
  const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  const original = { name: source.name, size: source.size };

  try {
    const split = isVideo(source) ? await splitVideo(id, source) : null;
    const file = split?.audio ?? new File(getSongsFolder(), `${id}${source.extension.toLowerCase()}`);
    if (!split) await source.copy(file);

    const probedSeconds = await getAudioDuration(file.uri).catch(() => 0);
    if (probedSeconds > MAX_MINUTES * 60) throw new SongTooLongError();
    const audio = await decodeAudioData(file.uri, WAVEFORM_SAMPLE_RATE);
    if (audio.duration > MAX_MINUTES * 60) throw new SongTooLongError();

    const tags = await readTags(file);
    const named = parseFileName(original.name);
    const picture = selectCover(tags?.picture);
    const cover = picture ? saveCover(id, picture) : (split?.still ?? null);

    return {
      id,
      title: tags?.title?.trim() || named.title,
      artist: tags?.artist?.trim() || named.artist || UNKNOWN_ARTIST,
      album: tags?.album,
      genre: tags?.genres?.[0],
      year: tags?.year,
      bpm: tags?.bpm,
      musicalKey: tags?.key,
      durationSeconds: audio.duration,
      waveform: getWaveform(audio),
      glow: cover ? await getGlow(cover) : DEFAULT_COVER.glow,
      isFavorite: false,
      addedAt: Date.now(),
      audioFile: file.name,
      video: split?.video,
      coverFile: cover?.name,
      original,
    };
  } catch (error) {
    deleteFilesOf(id);
    throw error;
  }
}
