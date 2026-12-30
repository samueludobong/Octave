import type { ImageSource } from 'expo-image';

/** Stands in when neither the tags nor the file name say who it's by. */
export const UNKNOWN_ARTIST = 'Unknown artist';

/** A song as saved in the library file. Paths are left out because the app's folder can move. */
export type StoredTrack = {
  id: string;
  title: string;
  artist: string;
  album?: string;
  genre?: string;
  year?: number;
  bpm?: number;
  musicalKey?: string;
  durationSeconds: number;
  /** Loudness across the song, each from 0 to 1. */
  waveform: number[];
  /** Two hex colors from the cover, main one first, for the glow behind it. */
  glow: [string, string];
  isFavorite: boolean;
  /** Milliseconds since 1970. */
  addedAt: number;
  /** The imported copy, in the songs folder. */
  audioFile: string;
  /** The video it came from, in the videos folder, and the size of its picture. */
  video?: { file: string; width: number; height: number };
  /** Artwork from the file's tags, or a still from its video, in the covers folder. */
  coverFile?: string;
  /** The file as it was picked, to spot the same one being imported again. */
  original: { name: string; size: number };
};

export type Track = StoredTrack & {
  uri: string;
  videoUri: string | null;
  cover: ImageSource | number;
};

export const SONG_VIEWS = ['Recently Added', 'Title', 'Artist', 'Favorites'] as const;
export type SongView = (typeof SONG_VIEWS)[number];

/** Expects tracks newest first, which is how the library keeps them. */
export function applySongView(tracks: Track[], view: SongView) {
  switch (view) {
    case 'Recently Added':
      return tracks;
    case 'Title':
      return [...tracks].sort((a, b) => a.title.localeCompare(b.title));
    case 'Artist':
      return [...tracks].sort(
        (a, b) => a.artist.localeCompare(b.artist) || a.title.localeCompare(b.title)
      );
    case 'Favorites':
      return tracks.filter((track) => track.isFavorite);
  }
}

export function searchTracks(tracks: Track[], query: string) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return tracks.filter((track) => {
    const text = `${track.title} ${track.artist} ${track.album ?? ''}`.toLowerCase();
    return words.every((word) => text.includes(word));
  });
}
