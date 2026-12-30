export type LyricLine = {
  /** Seconds into the song. */
  start: number;
  text: string;
};

/** Shown while nobody is singing. */
const INSTRUMENTAL = '♪';
/** Shorter pauses keep the last line up instead. */
const MIN_BREAK_SECONDS = 5;
/** How long a line is taken to last when there's no other line to tell. */
const TYPICAL_LINE_SECONDS = 3;

/** Octave used to put a note of its own before the first line, which lyrics saved then still have. */
export function dropOpeningNote(lines: LyricLine[]) {
  const [first] = lines;
  return lines.length > 1 && first.start === 0 && first.text === INSTRUMENTAL
    ? lines.slice(1)
    : lines;
}

/**
 * Puts a note in every long pause that's marked in the lyrics, which are timed lines without words.
 * The time before the first line isn't one.
 */
export function showBreaks(timed: LyricLine[]): LyricLine[] {
  const lines = timed.slice(timed.findIndex(({ text }) => text));
  return dropOpeningNote(
    lines.flatMap((line, index) => {
      if (line.text) return [line];
      const next = lines[index + 1];
      const isBreak =
        next !== undefined && next.text && next.start - line.start >= MIN_BREAK_SECONDS;
      return isBreak ? [{ ...line, text: INSTRUMENTAL }] : [];
    })
  );
}

/** Brings every line later, or earlier with a negative number. */
export function shiftLines(lines: LyricLine[], seconds: number): LyricLine[] {
  if (seconds === 0) return lines;
  return lines.map(({ start, text }) => ({ start: Math.max(start + seconds, 0), text }));
}

/** The words of synced lyrics, one line per row. */
export function getWords(lines: LyricLine[]) {
  return lines.map(({ text }) => text).join('\n');
}

/** The rows of a text that are sung, without empty ones and headings such as "[Chorus]". */
export function splitWords(text: string) {
  return text
    .split(/\r?\n/)
    .map((row) => row.replace(/\s+/g, ' ').trim())
    .filter((row) => row && !/^\[[^\]]*\]$/.test(row));
}

/** Pairs up the rows two versions have in common, in order, as their places in each. */
function matchRows(before: string[], after: string[]) {
  const common = Array.from({ length: before.length + 1 }, () =>
    new Array<number>(after.length + 1).fill(0)
  );
  for (let i = before.length - 1; i >= 0; i--) {
    for (let j = after.length - 1; j >= 0; j--) {
      common[i][j] =
        before[i] === after[j]
          ? common[i + 1][j + 1] + 1
          : Math.max(common[i + 1][j], common[i][j + 1]);
    }
  }
  const pairs: [number, number][] = [];
  let i = 0;
  let j = 0;
  while (i < before.length && j < after.length) {
    if (before[i] === after[j]) pairs.push([i++, j++]);
    else if (common[i + 1][j] >= common[i][j + 1]) i++;
    else j++;
  }
  return pairs;
}

/** The start at a place among timed rows, where 1.5 is halfway from the second to the third. */
function getStartAt(starts: number[], place: number): number | undefined {
  const row = Math.floor(place);
  if (place === row) return starts[row];
  const next = starts[row + 1];
  return next === undefined ? undefined : starts[row] + (next - starts[row]) * (place - row);
}

/**
 * Gives edited rows the starts of the ones they came from, up to where the timing stops, which can
 * be before the last row. Added rows share the time around them.
 * Null when so much has changed that the old timing says nothing about the new rows.
 */
export function carryStarts(before: string[], starts: number[], after: string[]): number[] | null {
  const pairs = matchRows(before, after);
  const timedPairs = pairs.filter(([row]) => row < starts.length);
  if (pairs.length < before.length / 2 && timedPairs.length < starts.length / 2) {
    // Every row was rewritten but none added or removed, as in a translation.
    return before.length === after.length ? [...starts] : null;
  }

  const carried: number[] = [];
  let row = 0;
  for (const [match, place] of [...pairs, [before.length, after.length]]) {
    const added = place - carried.length;
    const replaced = match - row;
    const until: number | undefined = starts[match];
    for (let index = 0; index < added; index++) {
      if (replaced > 0) {
        const start = getStartAt(starts, row + (index * replaced) / added);
        if (start === undefined) return carried;
        carried.push(start);
      } else {
        if (until === undefined) return carried;
        const from = starts[row - 1] ?? Math.max(until - TYPICAL_LINE_SECONDS * (added + 1), 0);
        carried.push(from + ((until - from) * (index + 1)) / (added + 1));
      }
    }
    if (until === undefined) return carried;
    carried.push(until);
    row = match + 1;
  }
  return carried;
}

/** Synced lyrics with edited words, or null when those are too different to keep the timing. */
export function retimeLines(lines: LyricLine[], words: string[]): LyricLine[] | null {
  if (lines.length === 0 || words.length === 0) return null;
  const starts = carryStarts(
    lines.map(({ text }) => text),
    lines.map(({ start }) => start),
    words
  );
  if (!starts) return null;
  // Nothing comes after rows added at the end to share the time with.
  while (starts.length < words.length) {
    starts.push(starts[starts.length - 1] + TYPICAL_LINE_SECONDS);
  }
  return words.map((text, index) => ({ start: starts[index], text }));
}
