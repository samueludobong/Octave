import type { NativeIntent } from 'expo-router';

/** Sharing a song to Octave opens `octave://expo-sharing`. The library is where it turns up. */
export const redirectSystemPath: NativeIntent['redirectSystemPath'] = ({ path }) =>
  path.includes('://expo-sharing') ? '/library' : path;
