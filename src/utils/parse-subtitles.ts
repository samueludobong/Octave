import { showBreaks, type LyricLine } from '@/utils/lyric-lines';

const CUE = /((?:\d+:)?\d{1,2}:\d{2}[.,]\d{1,3})\s*-->\s*((?:\d+:)?\d{1,2}:\d{2}[.,]\d{1,3})/;

const toSeconds = (time: string) =>
  time
    .replace(',', '.')
    .split(':')
    .reduce((total, part) => total * 60 + Number(part), 0);

/** Reads SRT and WebVTT subtitles, which many music videos come with. Empty for any other text. */
export function parseSubtitles(text: string): LyricLine[] {
  const timed = text.split(/\r?\n\s*\r?\n/).flatMap((block) => {
    const rows = block.split(/\r?\n/);
    const cueRow = rows.findIndex((row) => CUE.test(row));
    const cue = cueRow === -1 ? null : CUE.exec(rows[cueRow]);
    if (!cue) return [];
    const words = rows
      .slice(cueRow + 1)
      .join(' ')
      // Styling, such as <i> and {\an8}.
      .replace(/<[^>]*>|\{\\[^}]*\}/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    // The empty line marks where the words end, so a long pause after them can be shown.
    return [
      { start: toSeconds(cue[1]), text: words },
      { start: toSeconds(cue[2]), text: '' },
    ];
  });
  timed.sort((a, b) => a.start - b.start || a.text.length - b.text.length);
  if (!timed.some(({ text: words }) => words)) return [];
  return showBreaks(timed);
}
