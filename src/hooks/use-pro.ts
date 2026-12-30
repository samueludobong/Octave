import { useSyncExternalStore } from 'react';

import { ownsPro, readPurchases, readTestUnlock, subscribeToPurchases } from '@/data/purchases';

export function usePurchases() {
  return useSyncExternalStore(subscribeToPurchases, readPurchases, readPurchases);
}

/** Whether Octave Pro is unlocked: bought, or a build with the test switch on. */
export function useIsPro() {
  const read = () => ownsPro(readPurchases().ownership) || readTestUnlock();
  return useSyncExternalStore(subscribeToPurchases, read, read);
}

export function useTestUnlock() {
  return useSyncExternalStore(subscribeToPurchases, readTestUnlock, readTestUnlock);
}
