import { useEffect, useEffectEvent, useSyncExternalStore } from 'react';

import { loadLyrics, readLyrics, subscribeToLyrics } from '@/data/lyrics';
import type { Track } from '@/data/tracks';
import { useIsPro } from '@/hooks/use-pro';
import { shiftLines } from '@/utils/lyric-lines';

/** What's saved for a song, with the timing it came with and how far that's been moved. */
export function useSavedLyrics(id: string) {
  return useSyncExternalStore(
    subscribeToLyrics,
    () => readLyrics(id),
    () => null
  );
}

/** The song's lyrics, timed to fit it, or null while they load, when there are none, or without Pro. */
export function useLyrics(track: Track) {
  const isPro = useIsPro();
  const { id } = track;
  const saved = useSavedLyrics(id);

  const load = useEffectEvent(() => loadLyrics(track));
  useEffect(() => {
    if (isPro) load();
  }, [id, isPro]);

  if (!isPro || !saved || (!saved.lines && !saved.plain)) return null;
  const { lines, plain, checkedAt, offset = 0 } = saved;
  return { lines: lines && shiftLines(lines, offset), plain, checkedAt };
}
