import { useSyncExternalStore } from 'react';

import { readSeekDistance, subscribeToSeekDistance } from '@/data/seek-distance';

/** Seconds the skip buttons jump, as chosen in Settings. */
export function useSeekDistance() {
  return useSyncExternalStore(subscribeToSeekDistance, readSeekDistance, readSeekDistance);
}
