import { File } from 'expo-file-system';

import type { Lyrics } from '@/data/lyrics';
import { parseLrc, stripLrcTags } from '@/utils/parse-lrc';
import { parseSubtitles } from '@/utils/parse-subtitles';

/** Far more than any song has. Keeps a song picked by mistake from being read as text. */
const MAX_BYTES = 1_000_000;

/** The file isn't text, or has no words in it. */
export class NoLyricsError extends Error {}

function decode(bytes: Uint8Array) {
  const [first, second] = bytes;
  if (first === 0xff && second === 0xfe) return new TextDecoder('utf-16le').decode(bytes);
  if (first === 0xfe && second === 0xff) return new TextDecoder('utf-16be').decode(bytes);
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    // Older lyrics files from Windows.
    return new TextDecoder('windows-1252').decode(bytes);
  }
}

function toLyrics(text: string): Lyrics {
  const subtitles = parseSubtitles(text);
  const lines = subtitles.length > 0 ? subtitles : parseLrc(text);
  if (lines.length > 0) return { lines, plain: null };
  return { lines: null, plain: stripLrcTags(text) || null };
}

/** Opens the file picker and reads the lyrics in the chosen file. Null when nothing was chosen. */
export async function pickLyrics() {
  // Lyrics files have no type of their own to look for, so any file can be picked.
  const picked = await File.pickFileAsync();
  if (picked.canceled) return null;
  const file = picked.result;
  if (file.size > MAX_BYTES) throw new NoLyricsError('Too large');
  const text = decode(await file.bytes()).replace(/^\uFEFF/, '');
  if (text.includes('\0')) throw new NoLyricsError('Not text');
  const lyrics = toLyrics(text);
  if (!lyrics.lines && !lyrics.plain) throw new NoLyricsError('Empty');
  return { name: file.name, lyrics };
}
