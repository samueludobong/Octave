import { File, Paths } from 'expo-file-system';

const getFile = () => new File(Paths.document, 'last-track.txt');

/** Id of the last track the player was on, or null on a first launch. */
export function readLastTrackId(): string | null {
  try {
    const file = getFile();
    return file.exists ? file.textSync() : null;
  } catch {
    return null;
  }
}

export function saveLastTrackId(id: string) {
  try {
    getFile().write(id);
  } catch (error) {
    // Losing this only means the next launch starts on the first track.
    console.warn('Could not save the last played track', error);
  }
}
