import { showBreaks, type LyricLine } from '@/utils/lyric-lines';

const TIMESTAMP = /\[(\d+):(\d{1,2}(?:[.:]\d{1,3})?)\]/g;
const WORD_TIMESTAMP = /<\d+:\d{1,2}(?:[.:]\d{1,3})?>/g;
/** Details about the song, such as "[ar: Artist]", on a row of their own. */
const TAG_ROW = /^\s*\[(?:ar|al|ti|au|by|re|ve|la|length|offset|tool|#)\s*:.*\]\s*$/i;

/** Reads LRC text, such as "[01:23.45] Words", into lines in the order they're sung. */
export function parseLrc(lrc: string): LyricLine[] {
  // A positive offset brings the lyrics forward, in milliseconds.
  const offset = Number(/\[offset:\s*([+-]?\d+)\s*\]/i.exec(lrc)?.[1] ?? 0) / 1000;

  const timed = lrc.split(/\r?\n/).flatMap((row) => {
    const text = row.replace(TIMESTAMP, '').replace(WORD_TIMESTAMP, '').replace(/\s+/g, ' ').trim();
    // A line that repeats can carry several timestamps.
    return Array.from(row.matchAll(TIMESTAMP), ([, minutes, seconds]) => ({
      start: Math.max(Number(minutes) * 60 + Number(seconds.replace(':', '.')) - offset, 0),
      text,
    }));
  });
  timed.sort((a, b) => a.start - b.start);
  if (!timed.some(({ text }) => text)) return [];
  return showBreaks(timed);
}

/** The words of an LRC file that has no timing. */
export function stripLrcTags(lrc: string) {
  return lrc
    .split(/\r?\n/)
    .filter((row) => !TAG_ROW.test(row))
    .join('\n')
    .replace(TIMESTAMP, '')
    .trim();
}
