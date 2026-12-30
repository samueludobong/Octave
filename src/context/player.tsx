import { createContext, use, useEffect, useState, type ReactNode } from 'react';

import { useLibrary } from '@/context/library';
import type { Track } from '@/data/tracks';
import { readLastTrackId, saveLastTrackId } from '@/utils/last-track';

export type RepeatMode = 'off' | 'all' | 'one';

const NEXT_REPEAT: Record<RepeatMode, RepeatMode> = { off: 'all', all: 'one', one: 'off' };

function shuffled<T>(items: T[]) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

type Player = {
  /** The song that's playing or was last played. Null only while the library is empty. */
  track: Track | null;
  /** Everything after the current track in play order, wrapping back to the start. */
  queue: Track[];
  isPlaying: boolean;
  isShuffled: boolean;
  repeat: RepeatMode;
  /** Whether songs that came from a video show it. Kept from one song to the next. */
  prefersVideo: boolean;
  setPrefersVideo: (prefersVideo: boolean) => void;
  /** Plays a track, or toggles playback if it's already the current one. */
  playTrack: (id: string) => void;
  play: () => void;
  pause: () => void;
  togglePlay: () => void;
  toggleLike: () => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  next: () => void;
  previous: () => void;
  /** Moves on after a track finishes. Returns what happens next: the same track, another, or none. */
  finishTrack: () => 'replay' | 'next' | 'stop' | 'stay';
  /** Switches to a track without playing it. */
  cueTrack: (id: string) => void;
  /** Keeps the player on this track, stopping at its end, until the returned function is called. */
  holdTrack: () => () => void;
};

const PlayerContext = createContext<Player | null>(null);

export function PlayerProvider({ children }: { children: ReactNode }) {
  const { tracks, toggleFavorite } = useLibrary();
  const [currentId, setCurrentId] = useState(readLastTrackId);
  const [isPlaying, setIsPlaying] = useState(false);
  const [shuffledIds, setShuffledIds] = useState<string[] | null>(null);
  const [repeat, setRepeat] = useState<RepeatMode>('off');
  const [prefersVideo, setPrefersVideo] = useState(false);
  /** How many screens are keeping the player on this track. */
  const [holds, setHolds] = useState(0);
  const isHeld = holds > 0;

  // Falls back to the newest song on a first launch, or when the current one is deleted.
  const track = tracks.find(({ id }) => id === currentId) ?? tracks[0] ?? null;
  const trackId = track?.id ?? null;
  if (trackId !== currentId) {
    setCurrentId(trackId);
    setIsPlaying(false);
  }

  useEffect(() => {
    if (trackId) saveLastTrackId(trackId);
  }, [trackId]);

  // Songs added while shuffled go to the end, and deleted ones drop out.
  const order = shuffledIds
    ? [
        ...shuffledIds.flatMap((id) => tracks.find((candidate) => candidate.id === id) ?? []),
        ...tracks.filter(({ id }) => !shuffledIds.includes(id)),
      ]
    : tracks;
  const index = order.findIndex(({ id }) => id === trackId);

  const togglePlay = () => setIsPlaying((playing) => !playing && trackId !== null);
  const skip = (step: number) => {
    if (order.length > 0 && !isHeld) setCurrentId(order[(index + step + order.length) % order.length].id);
  };

  const player: Player = {
    track,
    queue: [...order.slice(index + 1), ...order.slice(0, Math.max(index, 0))],
    isPlaying,
    isShuffled: shuffledIds !== null,
    repeat,
    prefersVideo,
    setPrefersVideo,
    playTrack: (id) => {
      if (id === trackId) {
        togglePlay();
        return;
      }
      setCurrentId(id);
      setIsPlaying(true);
    },
    play: () => setIsPlaying(trackId !== null),
    pause: () => setIsPlaying(false),
    togglePlay,
    toggleLike: () => {
      if (trackId) toggleFavorite(trackId);
    },
    toggleShuffle: () => {
      if (shuffledIds) {
        setShuffledIds(null);
        return;
      }
      const others = tracks.map(({ id }) => id).filter((id) => id !== trackId);
      setShuffledIds(trackId ? [trackId, ...shuffled(others)] : null);
    },
    cycleRepeat: () => setRepeat(NEXT_REPEAT[repeat]),
    next: () => skip(1),
    previous: () => skip(-1),
    finishTrack: () => {
      if (isHeld) {
        setIsPlaying(false);
        return 'stay';
      }
      if (repeat === 'one' || (repeat === 'all' && order.length === 1)) return 'replay';
      if (repeat === 'off' && index === order.length - 1) {
        setIsPlaying(false);
        return 'stop';
      }
      skip(1);
      return 'next';
    },
    cueTrack: (id) => {
      setCurrentId(id);
      setIsPlaying(false);
    },
    holdTrack: () => {
      setHolds((count) => count + 1);
      return () => setHolds((count) => count - 1);
    },
  };

  return <PlayerContext value={player}>{children}</PlayerContext>;
}

export function usePlayer() {
  const player = use(PlayerContext);
  if (!player) throw new Error('usePlayer must be used inside PlayerProvider');
  return player;
}
