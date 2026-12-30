import { useEffect, useState } from 'react';

import { audioEngine } from '@/audio/engine';
import { usePlaybackPosition } from '@/context/playback-position';
import { usePlayer } from '@/context/player';
import { useSound } from '@/context/sound';
import type { LyricLine } from '@/utils/lyric-lines';

/**
 * Lines switch slightly early, so they're nearly in place by the time the words are sung.
 * In song time, so it stretches and shrinks with the tempo, like the move itself.
 */
const LEAD_SECONDS = 0.25;

function findLine(lines: LyricLine[], position: number) {
  const next = lines.findIndex(({ start }) => start - LEAD_SECONDS > position);
  return (next === -1 ? lines.length : next) - 1;
}

/** Index of the line being sung, or -1 before the first. Stays put while the seek bar is dragged. */
export function useActiveLine(lines: LyricLine[]) {
  const { position, isScrubbing, loop } = usePlaybackPosition();
  const { isPlaying } = usePlayer();
  const { tempo } = useSound();

  // The position only updates a few times a second, so a timer catches switches in between.
  const [early, setEarly] = useState<{ position: number; index: number } | null>(null);
  const current = findLine(lines, position);
  const nextStart = lines[current + 1]?.start;
  const loopEnd = loop.start !== null ? loop.end : null;

  useEffect(() => {
    if (!isPlaying || isScrubbing || nextStart === undefined) return;
    const switchAt = nextStart - LEAD_SECONDS;
    if (loopEnd !== null && position < loopEnd && switchAt >= loopEnd) return;
    // Still loading, or about to jump.
    if (Math.abs(audioEngine.position - position) > 1) return;
    const delay = ((switchAt - audioEngine.position) / tempo) * 1000;
    // Later ones are left to the next position update.
    if (delay > 500) return;
    const timer = setTimeout(() => setEarly({ position, index: current + 1 }), Math.max(delay, 0));
    return () => clearTimeout(timer);
  }, [current, isPlaying, isScrubbing, loopEnd, nextStart, position, tempo]);

  const live = early?.position === position ? early.index : current;

  // Dragging the seek bar leaves the lyrics where they were, so they move once, on release.
  const [settled, setSettled] = useState(live);
  if (!isScrubbing && settled !== live) setSettled(live);
  return isScrubbing ? Math.min(settled, lines.length - 1) : live;
}
