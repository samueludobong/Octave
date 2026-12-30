import { router } from 'expo-router';

/** Shows Octave Pro, which lives in Settings. Closes the player if it's open. */
export function openPaywall() {
  // Different each time, so Settings goes back to the top even if it was scrolled down.
  router.dismissTo({ pathname: '/settings', params: { showPro: Date.now() } });
}
