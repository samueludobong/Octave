import { Redirect, router, useLocalSearchParams, usePreventRemove } from 'expo-router';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { audioEngine } from '@/audio/engine';
import { CoverBackdrop } from '@/components/cover-backdrop';
import { StudioLines } from '@/components/lyrics/studio-lines';
import { Glass } from '@/components/now-playing/glass';
import { IconButton } from '@/components/now-playing/icon-button';
import { PlayButton } from '@/components/now-playing/play-button';
import { SeekBar } from '@/components/now-playing/seek-bar';
import { SkipButton } from '@/components/now-playing/skip-button';
import { PillButton } from '@/components/pill-button';
import { WindowHeader } from '@/components/window-header';
import { Brand } from '@/constants/brand';
import { useLibrary } from '@/context/library';
import { usePlaybackPosition } from '@/context/playback-position';
import { useSound } from '@/context/sound';
import { chooseLyrics, getSyncState, readLyrics, saveSyncProgress } from '@/data/lyrics';
import type { Track } from '@/data/tracks';
import { useHeldSong } from '@/hooks/use-held-song';
import { tap } from '@/utils/haptics';

/** How long before a line the song goes back to when it's undone, to hear it coming. */
const RUN_UP_SECONDS = 4;
/** Save turns up where Next was, so a press this soon after the last line was meant for that. */
const SAVE_DELAY_MS = 600;

export default function SyncStudioScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { tracks } = useLibrary();
  const track = tracks.find((candidate) => candidate.id === id);
  const [{ words, marks }] = useState(() => getSyncState(readLyrics(id)));
  if (!track) return null;
  // There's nothing to time before there are words.
  if (words.length === 0) {
    return <Redirect href={{ pathname: '/lyrics-notepad', params: { id } }} />;
  }
  return <SyncStudio track={track} words={words} firstMarks={marks} />;
}

const isSame = (a: number[], b: number[]) =>
  a.length === b.length && a.every((start, index) => start === b[index]);

type SyncStudioProps = {
  track: Track;
  words: string[];
  /** Start of every line timed on an earlier visit. */
  firstMarks: number[];
};

/** Times lyrics by ear: the song plays, and every line is pressed for as it starts. */
function SyncStudio({ track, words, firstMarks }: SyncStudioProps) {
  const { id, title, durationSeconds } = track;
  const insets = useSafeAreaInsets();
  const { cue, seek } = usePlaybackPosition();
  const { isPlaying, togglePlay } = useHeldSong(id);
  const { holdOriginal } = useSound();

  /** Start of every line timed so far, in order. */
  const [marks, setMarks] = useState(firstMarks);
  /** The ones to go on from after leaving. */
  const [savedMarks, setSavedMarks] = useState(firstMarks);
  const lastMarkAt = useRef(0);

  const isSaved = isSame(marks, savedMarks);
  const isDone = marks.length === words.length;
  const step = isDone ? 'save' : isPlaying ? 'next' : 'play';

  const begin = useEffectEvent(() => cue(track, marks[marks.length - 1] ?? 0));
  useEffect(() => begin(), []);

  // Lines are easier to catch in the song as it was recorded.
  const hold = useEffectEvent(holdOriginal);
  useEffect(() => hold(), []);

  const saveProgress = () => {
    saveSyncProgress(id, { words, marks });
    setSavedMarks(marks);
  };

  const disablePrevention = usePreventRemove(marks.length > 0 && !isSaved, ({ repeat }) => {
    Alert.alert('Leave Sync Studio?', 'Save your progress to go on from here later.', [
      {
        text: 'Save progress',
        onPress: () => {
          saveProgress();
          repeat();
        },
      },
      {
        text: 'Leave without saving',
        style: 'destructive',
        onPress: () => {
          setMarks(savedMarks);
          repeat();
        },
      },
      { text: 'Keep going', style: 'cancel' },
    ]);
  });

  const mark = () => {
    // Still loading.
    if (!audioEngine.isSounding) return;
    const now = audioEngine.position;
    tap();
    lastMarkAt.current = Date.now();
    setMarks((current) => {
      const earlier = current.filter((start) => start <= now);
      return earlier.length < words.length ? [...earlier, now] : current;
    });
  };

  // Going back in the song means timing the lines from there again.
  const redoFrom = (seconds: number) =>
    setMarks((current) => current.filter((start) => start <= seconds));

  const undo = () => {
    const last = marks[marks.length - 1];
    const before = marks[marks.length - 2] ?? 0;
    setMarks(marks.slice(0, -1));
    seek(Math.max(before, last - RUN_UP_SECONDS));
  };

  // After the song ends, it goes on from the last line there is, in case there are more to time.
  const toggle = () => togglePlay(marks[marks.length - 1]);

  const save = () => {
    if (Date.now() - lastMarkAt.current < SAVE_DELAY_MS) return;
    const lines = words.map((text, index) => ({
      start: Math.round(marks[index] * 100) / 100,
      text,
    }));
    chooseLyrics(id, { lines, plain: null }, { isHandmade: true, progress: undefined });
    setSavedMarks(marks);
    disablePrevention();
    // Back at the start, where the player shows how it turned out.
    seek(0);
    router.dismissTo('/player');
  };

  return (
    <View style={styles.screen}>
      <CoverBackdrop cover={track.cover} shade={0.55} />
      <View
        style={[styles.content, { paddingTop: insets.top + 6, paddingBottom: insets.bottom + 10 }]}>
        <WindowHeader heading="Sync Studio" title={title} onClose={() => router.back()}>
          <PillButton
            label={isSaved && marks.length > 0 ? 'Saved' : 'Save progress'}
            disabled={isSaved}
            onPress={() => {
              tap();
              saveProgress();
            }}
          />
        </WindowHeader>

        <StudioLines words={words} marks={marks} />

        <View style={styles.controls}>
          <SeekBar duration={durationSeconds} onSeek={redoFrom} />
          <View style={styles.playback}>
            <SkipButton direction="back" onPress={() => redoFrom(audioEngine.position)} />
            <PlayButton
              isPlaying={isPlaying}
              iconSize={24}
              onPress={toggle}
              style={styles.play}
            />
            <SkipButton direction="forward" />
          </View>
          <Text style={styles.count}>
            {marks.length} of {words.length} lines timed
          </Text>
          <Text style={styles.hint}>
            {isDone
              ? 'That’s every line. Save to see them in time.'
              : `Press Next the moment the ${marks.length === 0 ? 'first' : 'next'} line starts.`}
          </Text>
          <View style={styles.actions}>
            <Glass
              isInteractive
              style={[styles.undo, marks.length === 0 && styles.dimmed]}
              pointerEvents={marks.length === 0 ? 'none' : 'auto'}>
              <IconButton
                icon={{ ios: 'arrow.uturn.backward', android: 'undo', web: 'undo' }}
                label="Undo last line"
                size={22}
                onPress={undo}
              />
            </Glass>
            {/* Each step is a button of its own, so letting go of one can't press the next. */}
            {step === 'next' && (
              <MainButton
                key="next"
                label="Next"
                // As the finger lands, since letting go comes too late to be on time.
                onPressIn={mark}
              />
            )}
            {step === 'play' && (
              <MainButton
                key="play"
                label={marks.length > 0 ? 'Resume' : 'Start'}
                onPress={toggle}
              />
            )}
            {step === 'save' && <MainButton key="save" label="Save" onPress={save} />}
          </View>
        </View>
      </View>
    </View>
  );
}

type MainButtonProps = { label: string; onPress?: () => void; onPressIn?: () => void };

function MainButton({ label, onPress, onPressIn }: MainButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      onPressIn={onPressIn}
      style={({ pressed }) => [styles.main, pressed && styles.pressed]}>
      <Text style={styles.mainLabel}>{label}</Text>
    </Pressable>
  );
}

const ACTION_HEIGHT = 76;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    overflow: 'hidden',
    backgroundColor: Brand.background,
  },
  content: {
    flex: 1,
  },
  controls: {
    paddingHorizontal: 20,
  },
  playback: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 22,
  },
  play: {
    width: 84,
    height: 56,
    borderRadius: 28,
  },
  count: {
    marginTop: 14,
    color: Brand.text,
    fontSize: 15,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
  },
  hint: {
    marginTop: 3,
    color: 'rgba(255,255,255,0.7)',
    fontSize: 14,
    textAlign: 'center',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 12,
  },
  undo: {
    width: ACTION_HEIGHT,
    height: ACTION_HEIGHT,
    borderRadius: ACTION_HEIGHT / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dimmed: {
    opacity: 0.4,
  },
  main: {
    flex: 1,
    height: ACTION_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: ACTION_HEIGHT / 2,
    backgroundColor: Brand.red,
    boxShadow: Brand.redGlow,
  },
  pressed: {
    opacity: 0.75,
  },
  mainLabel: {
    color: Brand.text,
    fontSize: 24,
    fontWeight: '800',
  },
});
