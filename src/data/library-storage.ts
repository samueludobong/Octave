import { Directory, File, Paths } from 'expo-file-system';

import { DEFAULT_COVER } from '@/data/default-covers';
import type { StoredTrack, Track } from '@/data/tracks';

const getLibraryFile = () => new File(Paths.document, 'library.json');

function getFolder(name: string) {
  const folder = new Directory(Paths.document, name);
  if (!folder.exists) folder.create({ intermediates: true });
  return folder;
}
export const getSongsFolder = () => getFolder('songs');
export const getVideosFolder = () => getFolder('videos');
export const getCoversFolder = () => getFolder('covers');
export const getLyricsFolder = () => getFolder('lyrics');

/** The saved songs, or none on a first launch. */
export function readLibrary(): StoredTrack[] {
  try {
    const file = getLibraryFile();
    return file.exists ? JSON.parse(file.textSync()) : [];
  } catch (error) {
    console.warn('Could not read the library', error);
    return [];
  }
}

export function saveLibrary(tracks: StoredTrack[]) {
  try {
    getLibraryFile().writeSync(JSON.stringify(tracks));
  } catch (error) {
    console.warn('Could not save the library', error);
  }
}

export function resolveTrack(stored: StoredTrack): Track {
  return {
    ...stored,
    uri: new File(getSongsFolder(), stored.audioFile).uri,
    videoUri: stored.video ? new File(getVideosFolder(), stored.video.file).uri : null,
    cover: stored.coverFile
      ? { uri: new File(getCoversFolder(), stored.coverFile).uri }
      : DEFAULT_COVER.image,
    glow: stored.coverFile ? stored.glow : DEFAULT_COVER.glow,
  };
}

function deleteFile(file: File) {
  try {
    if (file.exists) file.delete();
  } catch (error) {
    console.warn('Could not delete', file.name, error);
  }
}

export function deleteCover({ coverFile }: StoredTrack) {
  if (coverFile) deleteFile(new File(getCoversFolder(), coverFile));
}

/** Removes Octave's own copy of the song, its video and its cover. The original file isn't touched. */
export function deleteTrackFiles(track: StoredTrack) {
  deleteFile(new File(getSongsFolder(), track.audioFile));
  if (track.video) deleteFile(new File(getVideosFolder(), track.video.file));
  deleteCover(track);
}

/** Bytes taken up by songs, videos, covers and lyrics. */
export function getStorageUsed() {
  return [getSongsFolder(), getVideosFolder(), getCoversFolder(), getLyricsFolder()].reduce(
    (total, folder) => total + (folder.size ?? 0),
    0
  );
}
