import { Alert } from 'react-native';

import { readLyrics } from '@/data/lyrics';

/** Asks before a song's lyrics are replaced, if they're ones that were written or synced by hand. */
export function confirmReplacing(id: string, replace: () => void) {
  if (!readLyrics(id)?.isHandmade) {
    replace();
    return;
  }
  Alert.alert('Replace your own lyrics?', 'You wrote or synced the ones this song has now.', [
    { text: 'Keep mine', style: 'cancel' },
    { text: 'Replace', style: 'destructive', onPress: replace },
  ]);
}
