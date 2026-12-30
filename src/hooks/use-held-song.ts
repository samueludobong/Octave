import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useEffect, useEffectEvent, useId } from 'react';

import { audioEngine } from '@/audio/engine';
import { usePlaybackPosition } from '@/context/playback-position';
import { usePlayer } from '@/context/player';

/** How close to the end counts as the song being over. */
const END_SECONDS = 0.3;

const ignore = (error: unknown) => console.warn('Could not change whether the screen sleeps', error);

/**
 * For screens where a song is worked on by ear. The player stays on it when it ends instead of
 * playing the next one, and the screen doesn't go to sleep while it plays.
 */
export function useHeldSong(id: string) {
  const { track, isPlaying: isAnyPlaying, playTrack, holdTrack } = usePlayer();
  const { seek } = usePlaybackPosition();
  const isCurrent = track?.id === id;
  const isPlaying = isCurrent && isAnyPlaying;

  const hold = useEffectEvent(holdTrack);
  useEffect(() => (isCurrent ? hold() : undefined), [isCurrent]);

  const tag = useId();
  useEffect(() => {
    if (!isPlaying) return;
    activateKeepAwakeAsync(tag).catch(ignore);
    return () => {
      deactivateKeepAwake(tag).catch(ignore);
    };
  }, [isPlaying, tag]);

  return {
    isCurrent,
    isPlaying,
    /** Plays or pauses. Once the song is over, playing it again goes back to `restartAt`. */
    togglePlay: (restartAt = 0) => {
      const isOver = isCurrent && audioEngine.position >= track.durationSeconds - END_SECONDS;
      if (isOver && !isPlaying) seek(restartAt);
      playTrack(id);
    },
  };
}
