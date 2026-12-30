import { router, useLocalSearchParams, usePreventRemove } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Alert, KeyboardAvoidingView, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PillButton } from '@/components/pill-button';
import { WindowHeader } from '@/components/window-header';
import { PlayButton } from '@/components/now-playing/play-button';
import { SKIP_BUTTON_SIZE, SkipButton } from '@/components/now-playing/skip-button';
import { Brand } from '@/constants/brand';
import { useLibrary } from '@/context/library';
import { chooseLyrics, getSyncState, getText } from '@/data/lyrics';
import type { Track } from '@/data/tracks';
import { useHeldSong } from '@/hooks/use-held-song';
import { useSavedLyrics } from '@/hooks/use-lyrics';
import { retimeLines, splitWords } from '@/utils/lyric-lines';

const HINT = 'Write the words line by line as you hear them.';

export default function LyricsNotepadScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { tracks } = useLibrary();
  const track = tracks.find((candidate) => candidate.id === id);
  return track ? <LyricsNotepad track={track} /> : null;
}

/** Whether two texts have the same lines to sing. */
const hasSameWords = (a: string, b: string) =>
  splitWords(a).join('\n') === splitWords(b).join('\n');

function LyricsNotepad({ track }: { track: Track }) {
  const { id, title } = track;
  const insets = useSafeAreaInsets();
  const { isCurrent, isPlaying, togglePlay } = useHeldSong(id);

  const lyrics = useSavedLyrics(id);
  const savedText = getText(lyrics);
  const hasProgress = getSyncState(lyrics).marks.length > 0;
  // The field keeps its own text after this, so fast typing is never overwritten.
  const [firstText] = useState(savedText);
  const [text, setText] = useState(savedText);

  const input = useRef<ComponentRef<typeof TextInput>>(null);
  useEffect(() => {
    // The text goes in before the field has a size, which leaves it scrolled past the first line.
    input.current?.setSelection(0, 0);
  }, []);

  const words = splitWords(text);
  // Synced lyrics have no room for blank lines and headings, so those don't count as changes to them.
  const isChanged = lyrics?.lines
    ? !hasSameWords(text, savedText)
    : text.trim() !== savedText.trim();

  const disablePrevention = usePreventRemove(isChanged, ({ repeat }) => {
    Alert.alert('Discard your changes?', 'The words you wrote haven’t been saved.', [
      { text: 'Keep writing', style: 'cancel' },
      {
        text: 'Discard',
        style: 'destructive',
        onPress: () => {
          setText(savedText);
          repeat();
        },
      },
    ]);
  });

  /** Lines that stayed or were only touched up keep their timing. */
  const getRetimed = () => (lyrics?.lines ? retimeLines(lyrics.lines, words) : null);

  const save = () => {
    if (!isChanged) return;
    const lines = getRetimed();
    chooseLyrics(id, lines ? { lines, plain: null } : { lines: null, plain: text.trim() }, {
      offset: lines ? lyrics?.offset : undefined,
      isHandmade: true,
    });
  };

  const saveAndClose = () => {
    save();
    disablePrevention();
    router.back();
  };

  const done = () => {
    if (!isChanged || !lyrics?.lines || getRetimed()) {
      saveAndClose();
      return;
    }
    Alert.alert(
      'These words need syncing',
      'They’re too different from the synced ones to keep their timing.',
      [
        { text: 'Keep writing', style: 'cancel' },
        { text: 'Save anyway', style: 'destructive', onPress: saveAndClose },
      ]
    );
  };

  return (
    // The bottom margin goes behind the keyboard instead of on top of it.
    <KeyboardAvoidingView
      behavior="padding"
      keyboardVerticalOffset={-insets.bottom}
      style={[styles.screen, { paddingTop: insets.top + 6 }]}>
      <WindowHeader heading="Notepad" title={title} onClose={() => router.back()}>
        <PillButton label="Save" disabled={!isChanged || words.length === 0} onPress={done} />
      </WindowHeader>
      <Text style={styles.hint}>{HINT}</Text>
      <TextInput
        ref={input}
        multiline
        autoFocus={!firstText}
        defaultValue={firstText}
        onChangeText={setText}
        accessibilityLabel="Lyrics"
        accessibilityHint={HINT}
        placeholder={'First line\nSecond line\nThird line'}
        placeholderTextColor="rgba(255,255,255,0.22)"
        keyboardAppearance="dark"
        selectionColor={Brand.red}
        style={styles.input}
      />
      <View style={[styles.bar, { paddingBottom: insets.bottom + 10 }]}>
        {isCurrent && <SkipButton direction="back" />}
        <PlayButton
          isPlaying={isPlaying}
          iconSize={20}
          onPress={() => togglePlay()}
          style={styles.play}
        />
        <Pressable
          accessibilityRole="button"
          disabled={words.length === 0}
          onPress={() => {
            save();
            router.push({ pathname: '/sync-studio', params: { id } });
          }}
          style={({ pressed }) => [
            styles.proceed,
            (pressed || words.length === 0) && styles.dimmed,
          ]}>
          <Text numberOfLines={1} adjustsFontSizeToFit style={styles.proceedLabel}>
            {hasProgress ? 'Continue in Sync Studio' : 'Proceed to Sync Studio'}
          </Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Brand.background,
  },
  hint: {
    marginTop: 14,
    paddingHorizontal: 20,
    color: Brand.textMuted,
    fontSize: 15,
  },
  input: {
    flex: 1,
    marginTop: 6,
    paddingTop: 10,
    paddingBottom: 20,
    paddingHorizontal: 20,
    color: Brand.text,
    fontSize: 20,
    lineHeight: 32,
    fontWeight: '500',
    textAlignVertical: 'top',
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingTop: 10,
    paddingHorizontal: 20,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.14)',
  },
  play: {
    width: SKIP_BUTTON_SIZE,
    height: SKIP_BUTTON_SIZE,
    borderRadius: SKIP_BUTTON_SIZE / 2,
  },
  proceed: {
    flex: 1,
    height: SKIP_BUTTON_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: SKIP_BUTTON_SIZE / 2,
    backgroundColor: Brand.red,
  },
  dimmed: {
    opacity: 0.4,
  },
  proceedLabel: {
    color: Brand.text,
    fontSize: 16,
    fontWeight: '700',
  },
});
