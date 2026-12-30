import {
  createContext,
  use,
  useEffect,
  useEffectEvent,
  useState,
  type ReactNode,
} from 'react';
import { Alert } from 'react-native';

import { audioEngine } from '@/audio/engine';
import { useSystemControls } from '@/audio/use-system-controls';
import { usePlayer } from '@/context/player';
import type { Track } from '@/data/tracks';

/** Shortest loop allowed, so a double tap can't lock A and B together. */
const MIN_LOOP_SECONDS = 1;

export type LoopPoint = 'start' | 'end';
export type LoopTarget = LoopPoint | 'section';
type Loop = { start: number | null; end: number | null };
const NO_LOOP: Loop = { start: null, end: null };

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

function getMovedLoop(loop: Loop, target: LoopTarget, seconds: number, duration: number): Loop {
  const { start, end } = loop;
  if (target === 'section') {
    if (start === null || end === null) return loop;
    const length = end - start;
    const moved = clamp(seconds, 0, duration - length);
    return { start: moved, end: moved + length };
  }
  if (loop[target] === null) return loop;
  const min = target === 'end' && start !== null ? start + MIN_LOOP_SECONDS : 0;
  const max = target === 'start' && end !== null ? end - MIN_LOOP_SECONDS : duration;
  return { ...loop, [target]: clamp(seconds, min, max) };
}

type PlaybackPosition = {
  /** Seconds into the current track. */
  position: number;
  loop: Loop;
  seek: (seconds: number) => void;
  /** Gets a song ready at that point, paused and without a loop. */
  cue: (song: Track, seconds: number) => void;
  /** While true the song plays on but the position follows the finger, and jumps on release. */
  isScrubbing: boolean;
  setIsScrubbing: (isScrubbing: boolean) => void;
  /** Locks A, then B, then clears both. */
  advanceLoop: () => void;
  /**
   * Moves a locked point, stopping short of the other one, or the whole section to a new start,
   * keeping its length.
   */
  moveLoop: (target: LoopTarget, seconds: number) => void;
  /** The last move of a drag, which also goes back to A. */
  dropLoop: (target: LoopTarget, seconds: number) => void;
};

function applyLoop({ start, end }: Loop) {
  audioEngine.setLoop(start !== null && end !== null ? { start, end } : null);
}

const PlaybackPositionContext = createContext<PlaybackPosition | null>(null);

/**
 * Drives the audio engine and reports where it is.
 * Kept apart from PlayerProvider so only what shows the position re-renders as it moves.
 */
export function PlaybackPositionProvider({ children }: { children: ReactNode }) {
  const { track, isPlaying, pause, finishTrack, cueTrack } = usePlayer();
  const [position, setPosition] = useState(0);
  const [loop, setLoop] = useState(NO_LOOP);
  const [isScrubbing, setIsScrubbing] = useState(false);

  const trackId = track?.id ?? null;
  const uri = track?.uri ?? null;
  const duration = track?.durationSeconds ?? 0;

  const [positionTrackId, setPositionTrackId] = useState(trackId);
  if (positionTrackId !== trackId) {
    setPositionTrackId(trackId);
    setPosition(0);
    setLoop(NO_LOOP);
  }

  const onPosition = useEffectEvent((seconds: number) => {
    if (!isScrubbing) setPosition(seconds);
  });
  const onEnded = useEffectEvent(() => {
    // Letting go of the seek bar picks up from there, or finishes the song if that's the end.
    if (isScrubbing) return;
    const result = finishTrack();
    if (result === 'next') return;
    if (result === 'stay') {
      setPosition(duration);
      return;
    }
    if (result === 'stop') audioEngine.pause();
    audioEngine.seek(0);
    setPosition(0);
  });
  const onError = useEffectEvent((error: unknown) => {
    console.log('Playback failed', error);
    pause();
    Alert.alert('Couldn’t play this song', track?.title);
  });

  useEffect(() => {
    audioEngine.onPosition = (seconds) => onPosition(seconds);
    audioEngine.onEnded = () => onEnded();
    audioEngine.onError = (error) => onError(error);
  }, []);

  // The song goes first, so a new one never starts with the old one's loop or play state.
  useEffect(() => audioEngine.setSong(uri), [uri]);
  useEffect(() => {
    if (isPlaying) audioEngine.play();
    else audioEngine.pause();
  }, [isPlaying]);
  useEffect(() => applyLoop(loop), [loop]);

  const commitScrub = useEffectEvent(() => audioEngine.seek(position));
  useEffect(() => {
    if (!isScrubbing) return;
    return () => commitScrub();
  }, [isScrubbing]);

  const seek = (seconds: number) => {
    const target = Math.min(Math.max(seconds, 0), duration);
    setPosition(target);
    if (!isScrubbing) audioEngine.seek(target);
  };
  useSystemControls(seek);

  const value: PlaybackPosition = {
    position,
    loop,
    seek,
    cue: (song, seconds) => {
      cueTrack(song.id);
      setPositionTrackId(song.id);
      setLoop(NO_LOOP);
      setPosition(seconds);
      // Paused before it jumps, or the song would be heard for a moment.
      audioEngine.pause();
      audioEngine.setLoop(null);
      // Now rather than with the next render, since a new song always starts from the beginning.
      audioEngine.setSong(song.uri);
      audioEngine.seek(seconds);
    },
    isScrubbing,
    setIsScrubbing,
    advanceLoop: () => {
      const now = audioEngine.position;
      if (loop.start === null) {
        setLoop({ start: now, end: null });
      } else if (loop.end !== null) {
        setLoop(NO_LOOP);
      } else if (Math.abs(now - loop.start) >= MIN_LOOP_SECONDS) {
        // Seeking back before locking B just swaps the two points.
        setLoop({
          start: Math.min(loop.start, now),
          end: Math.max(loop.start, now),
        });
      }
    },
    moveLoop: (target, seconds) =>
      setLoop((current) => getMovedLoop(current, target, seconds, duration)),
    dropLoop: (target, seconds) => {
      const next = getMovedLoop(loop, target, seconds, duration);
      setLoop(next);
      // The engine needs the new loop before the jump, or it could start inside the old one.
      applyLoop(next);
      if (next.start !== null) seek(next.start);
    },
  };

  return <PlaybackPositionContext value={value}>{children}</PlaybackPositionContext>;
}

export function usePlaybackPosition() {
  const value = use(PlaybackPositionContext);
  if (!value) throw new Error('usePlaybackPosition must be used inside PlaybackPositionProvider');
  return value;
}
