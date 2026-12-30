import { File, Paths } from 'expo-file-system';

/** Seconds the skip buttons can jump. */
export const SEEK_DISTANCES = [5, 10, 15, 30] as const;
export type SeekDistance = (typeof SEEK_DISTANCES)[number];

const DEFAULT_DISTANCE: SeekDistance = 10;

const getFile = () => new File(Paths.document, 'seek-distance.txt');

function readSaved(): SeekDistance {
  try {
    const file = getFile();
    const saved = file.exists ? Number(file.textSync()) : null;
    return SEEK_DISTANCES.find((distance) => distance === saved) ?? DEFAULT_DISTANCE;
  } catch {
    return DEFAULT_DISTANCE;
  }
}

let current = readSaved();
const listeners = new Set<() => void>();

export const readSeekDistance = () => current;

export function subscribeToSeekDistance(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function setSeekDistance(distance: SeekDistance) {
  current = distance;
  listeners.forEach((listener) => listener());
  try {
    getFile().write(String(distance));
  } catch (error) {
    // Losing this only means the next launch goes back to the previous distance.
    console.warn('Could not save the seek distance', error);
  }
}
