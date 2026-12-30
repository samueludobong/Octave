import { File } from 'expo-file-system';
import { createContext, use, useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react';
import { Alert, AppState } from 'react-native';

import { addCover } from '@/data/covers';
import { importSong, isVideo, preloadTagReaders, SongTooLongError } from '@/data/import-song';
import {
  deleteCover,
  deleteTrackFiles,
  readLibrary,
  resolveTrack,
  saveLibrary,
} from '@/data/library-storage';
import { deleteLyrics, loadLyrics } from '@/data/lyrics';
import { discardSharedCopy, takeSharedSongs } from '@/data/shared-songs';
import type { StoredTrack, Track } from '@/data/tracks';
import { useIsPro } from '@/hooks/use-pro';
import { openPaywall } from '@/utils/open-paywall';

type ImportProgress = { current: number; total: number };

type Metadata = {
  title: string;
  artist: string;
  /** A picture to use as the new cover, or null to keep the one there is. */
  cover: File | null;
};

type Library = {
  /** Newest first. */
  tracks: Track[];
  importProgress: ImportProgress | null;
  /** Opens the file picker and adds what's chosen. */
  importSongs: () => Promise<void>;
  toggleFavorite: (id: string) => void;
  /** Changes how a song is shown. Fails without changing anything if the cover can't be saved. */
  editMetadata: (id: string, metadata: Metadata) => Promise<void>;
  deleteTrack: (id: string) => void;
};

const LibraryContext = createContext<Library | null>(null);

function getProblem(error: unknown) {
  if (error instanceof SongTooLongError) return error.message.toLowerCase();
  if (error instanceof Error && 'code' in error && error.code === 'ERR_NO_SOUND') return 'has no sound';
  return 'can’t be played';
}

function reportProblems(problems: string[], needsPro: boolean) {
  if (problems.length === 0) return;
  Alert.alert(
    problems.length === 1 ? 'A song wasn’t added' : `${problems.length} songs weren’t added`,
    problems.join('\n'),
    needsPro
      ? [
          { text: 'Not now', style: 'cancel' },
          { text: 'See Octave Pro', isPreferred: true, onPress: openPaywall },
        ]
      : undefined
  );
}

export function LibraryProvider({ children }: { children: ReactNode }) {
  const isPro = useIsPro();
  const [stored, setStored] = useState(readLibrary);
  const [importProgress, setImportProgress] = useState<ImportProgress | null>(null);

  const saved = useRef(stored);
  useEffect(() => {
    if (saved.current === stored) return;
    saved.current = stored;
    saveLibrary(stored);
  }, [stored]);

  useEffect(() => {
    if (__DEV__) preloadTagReaders();
  }, []);

  const waiting = useRef<File[]>([]);
  const isImporting = useRef(false);

  /** Adds the files one by one. Files that arrive meanwhile join the same run. */
  const addSongs = async (files: File[]) => {
    waiting.current.push(...files);
    if (isImporting.current || waiting.current.length === 0) return;
    isImporting.current = true;

    const problems: string[] = [];
    let needsPro = false;
    const known: StoredTrack['original'][] = saved.current.map((track) => track.original);
    for (let current = 1; waiting.current.length > 0; current += 1) {
      const file = waiting.current.shift()!;
      setImportProgress({ current, total: current + waiting.current.length });
      const { name } = file;
      if (known.some((original) => original.name === name && original.size === file.size)) {
        problems.push(`${name}: already in your library`);
        discardSharedCopy(file);
        continue;
      }
      if (isVideo(file) && !isPro) {
        problems.push(`${name}: videos need Octave Pro`);
        needsPro = true;
        discardSharedCopy(file);
        continue;
      }
      try {
        const track = await importSong(file);
        known.push(track.original);
        setStored((current) => [track, ...current]);
        // Runs on its own so a slow connection never holds up the import.
        if (isPro) loadLyrics(track);
      } catch (error) {
        // Already reported to the user, so not a warning.
        console.log('Could not import', name, error);
        problems.push(
          `${name}: ${getProblem(error)}`
        );
      }
      discardSharedCopy(file);
    }
    isImporting.current = false;
    setImportProgress(null);
    reportProblems(problems, needsPro);
  };

  const importSongs = async () => {
    if (importProgress) return;
    try {
      const picked = await File.pickFileAsync({ multipleFiles: true, mimeTypes: ['audio/*'] });
      if (!picked.canceled) addSongs(picked.result);
    } catch (error) {
      console.warn('Could not open the file picker', error);
      Alert.alert('Couldn’t open your files', 'Please try again.');
    }
  };

  const receiveSharedSongs = useEffectEvent(async () => {
    try {
      addSongs(await takeSharedSongs());
    } catch (error) {
      console.warn('Could not read the shared songs', error);
      Alert.alert('Couldn’t add what you shared', 'Please try sharing it again.');
    }
  });

  // Sharing to Octave opens it, so there can be songs waiting whenever it comes to the front.
  useEffect(() => {
    receiveSharedSongs();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') receiveSharedSongs();
    });
    return () => subscription.remove();
  }, []);

  const library: Library = {
    tracks: stored.map(resolveTrack),
    importProgress,
    importSongs,
    toggleFavorite: (id) =>
      setStored((current) =>
        current.map((track) =>
          track.id === id ? { ...track, isFavorite: !track.isFavorite } : track
        )
      ),
    editMetadata: async (id, { title, artist, cover }) => {
      const track = stored.find((candidate) => candidate.id === id);
      if (!track) return;
      const changes = { title, artist, ...(cover && (await addCover(id, cover))) };
      setStored((current) =>
        current.map((candidate) => (candidate.id === id ? { ...candidate, ...changes } : candidate))
      );
      if (cover) deleteCover(track);
      // A song without lyrics may have some under its new name.
      if (isPro) loadLyrics({ ...track, ...changes });
    },
    deleteTrack: (id) => {
      const track = stored.find((candidate) => candidate.id === id);
      if (!track) return;
      setStored((current) => current.filter((candidate) => candidate.id !== id));
      deleteTrackFiles(track);
      deleteLyrics(id);
    },
  };

  return <LibraryContext value={library}>{children}</LibraryContext>;
}

export function useLibrary() {
  const library = use(LibraryContext);
  if (!library) throw new Error('useLibrary must be used inside LibraryProvider');
  return library;
}
