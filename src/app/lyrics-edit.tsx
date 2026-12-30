import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';

import { EditOption } from '@/components/lyrics/edit-option';
import { SheetHeader } from '@/components/lyrics/sheet-header';
import { TimingPanel } from '@/components/lyrics/timing-panel';
import { useLibrary } from '@/context/library';
import { chooseLyrics, getSyncState } from '@/data/lyrics';
import { NoLyricsError, pickLyrics } from '@/data/lyrics-file';
import type { Track } from '@/data/tracks';
import { useSavedLyrics } from '@/hooks/use-lyrics';
import { confirmReplacing } from '@/utils/confirm-replacing';

export default function LyricsEditSheet() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { tracks } = useLibrary();
  const track = tracks.find((candidate) => candidate.id === id);
  return track ? <LyricsEdit track={track} /> : null;
}

function LyricsEdit({ track }: { track: Track }) {
  const { id, title } = track;
  const lyrics = useSavedLyrics(id);
  const hasWords = Boolean(lyrics?.lines || lyrics?.plain);
  const { words, marks } = getSyncState(lyrics);
  const [uploaded, setUploaded] = useState<string | null>(null);
  // The file picker can take a moment to open, and only one can be.
  const [isPicking, setIsPicking] = useState(false);

  const upload = async () => {
    setIsPicking(true);
    try {
      const picked = await pickLyrics();
      if (!picked) return;
      chooseLyrics(id, picked.lyrics);
      setUploaded(picked.name);
    } catch (error) {
      if (error instanceof NoLyricsError) {
        Alert.alert('No lyrics in that file', 'Pick an LRC, SRT or plain text file.');
        return;
      }
      console.warn('Could not read the lyrics file', error);
      Alert.alert('Couldn’t open that file', 'Please try again.');
    } finally {
      setIsPicking(false);
    }
  };

  return (
    // Kept as a real native view: flattened, its children break the form sheet's layout check.
    <View collapsable={false} style={styles.sheet}>
      <SheetHeader
        heading="Edit lyrics"
        title={title}
        detail={lyrics?.lines ? 'Synced' : hasWords ? 'Not synced' : 'No lyrics yet'}
      />
      <ScrollView contentContainerStyle={styles.content}>
        {lyrics?.lines && (
          <TimingPanel track={track} lyrics={{ ...lyrics, lines: lyrics.lines }} />
        )}
        <EditOption
          icon={{ ios: 'square.and.arrow.up', android: 'upload_file', web: 'upload_file' }}
          title="Upload lyrics"
          detail={uploaded ? `Added ${uploaded}` : 'An LRC, SRT or text file from your phone'}
          disabled={isPicking}
          onPress={() => confirmReplacing(id, upload)}
        />
        <EditOption
          icon={{ ios: 'square.and.pencil', android: 'edit_note', web: 'edit_note' }}
          title="Notepad"
          detail={hasWords ? 'Edit the words, line by line' : 'Write the words yourself, line by line'}
          onPress={() => router.push({ pathname: '/lyrics-notepad', params: { id } })}
        />
        <EditOption
          icon={{ ios: 'hand.tap', android: 'touch_app', web: 'touch_app' }}
          title="Sync Studio"
          detail={
            !hasWords
              ? 'Write or upload the words first'
              : marks.length > 0
                ? `Continue, ${marks.length} of ${words.length} lines timed`
                : lyrics?.lines
                  ? 'Time every line again yourself'
                  : 'Tap along to time every line'
          }
          disabled={!hasWords}
          onPress={() => router.push({ pathname: '/sync-studio', params: { id } })}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    flex: 1,
    paddingTop: 28,
  },
  content: {
    paddingTop: 6,
    paddingBottom: 40,
  },
});
