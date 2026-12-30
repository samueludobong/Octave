import { Directory, File, Paths } from 'expo-file-system';
import {
  clearSharedPayloads,
  getResolvedSharedPayloadsAsync,
  getSharedPayloads,
} from 'expo-sharing';
import { Platform } from 'react-native';

const getInbox = () => new Directory(Paths.cache, 'shared-songs');

let isTaking = false;

/**
 * Takes the files other apps have shared with Octave, if any. They're moved out of the shared
 * folder straight away: clearing it deletes everything in it, and a file that crashes the import
 * mustn't be tried again on every launch.
 */
export async function takeSharedSongs(): Promise<File[]> {
  if (Platform.OS === 'web' || isTaking || getSharedPayloads().length === 0) return [];
  isTaking = true;
  try {
    const payloads = await getResolvedSharedPayloadsAsync();
    return payloads.flatMap(({ contentUri }, index) => {
      if (!contentUri?.startsWith('file:')) return [];
      const file = new File(contentUri);
      // Each gets its own folder, so files with the same name can't replace each other.
      const folder = new Directory(getInbox(), `${Date.now()}-${index}`);
      folder.create({ intermediates: true });
      file.moveSync(folder);
      // Moving a file points it at its new place.
      return [file];
    });
  } finally {
    clearSharedPayloads();
    isTaking = false;
  }
}

/** Deletes a file that came from `takeSharedSongs` once it's dealt with. Others aren't touched. */
export function discardSharedCopy(file: File) {
  if (!file.uri.startsWith(getInbox().uri)) return;
  try {
    file.parentDirectory.delete();
  } catch (error) {
    console.warn('Could not delete', file.name, error);
  }
}
