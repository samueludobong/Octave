import type { File } from 'expo-file-system';
import { Image } from 'expo-image';
import { router, useLocalSearchParams, usePreventRemove } from 'expo-router';
import { useRef, useState, type ComponentProps, type ComponentRef } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CoverBackdrop } from '@/components/cover-backdrop';
import { PillButton } from '@/components/pill-button';
import { WindowHeader } from '@/components/window-header';
import { Brand } from '@/constants/brand';
import { useLibrary } from '@/context/library';
import { pickArtwork, type ArtworkSource } from '@/data/pick-artwork';
import { UNKNOWN_ARTIST, type Track } from '@/data/tracks';

export default function EditMetadataScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { tracks } = useLibrary();
  const track = tracks.find((candidate) => candidate.id === id);
  return track ? <EditMetadata track={track} /> : null;
}

function EditMetadata({ track }: { track: Track }) {
  const insets = useSafeAreaInsets();
  const { editMetadata } = useLibrary();
  const artistField = useRef<ComponentRef<typeof TextInput>>(null);

  // "Unknown artist" stands for none, so it isn't something to edit.
  const savedArtist = track.artist === UNKNOWN_ARTIST ? '' : track.artist;
  const [title, setTitle] = useState(track.title);
  const [artist, setArtist] = useState(savedArtist);
  const [newCover, setNewCover] = useState<File | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const cover = newCover ? { uri: newCover.uri } : track.cover;
  const isChanged =
    title.trim() !== track.title || artist.trim() !== savedArtist || newCover !== null;

  const disablePrevention = usePreventRemove(isChanged, ({ repeat }) => {
    Alert.alert('Discard your changes?', 'The song will stay as it was.', [
      { text: 'Keep editing', style: 'cancel' },
      {
        text: 'Discard',
        style: 'destructive',
        onPress: () => {
          setTitle(track.title);
          setArtist(savedArtist);
          setNewCover(null);
          repeat();
        },
      },
    ]);
  });

  const pickCover = async (source: ArtworkSource) => {
    // A second picker can't open over the first.
    if (isBusy) return;
    setIsBusy(true);
    try {
      const picked = await pickArtwork(source);
      if (picked) setNewCover(picked);
    } catch (error) {
      console.warn('Could not use the picture', error);
      Alert.alert('Couldn’t use that picture', 'Please try another one.');
    }
    setIsBusy(false);
  };

  const save = async () => {
    setIsBusy(true);
    try {
      await editMetadata(track.id, {
        title: title.trim(),
        artist: artist.trim() || UNKNOWN_ARTIST,
        cover: newCover,
      });
      // Saved by now, so there's nothing left to ask about.
      setNewCover(null);
      disablePrevention();
      router.back();
    } catch (error) {
      console.warn('Could not save the song', error);
      Alert.alert('Couldn’t save your changes', 'Your phone may be out of space.');
      setIsBusy(false);
    }
  };

  return (
    <View style={styles.screen}>
      <CoverBackdrop cover={cover} shade={0.6} />
      <View style={[styles.header, { paddingTop: insets.top + 6 }]}>
        <WindowHeader heading="Edit Metadata" title={track.title} onClose={() => router.back()}>
          <PillButton
            label="Save"
            isMain
            disabled={!isChanged || !title.trim() || isBusy}
            onPress={save}
          />
        </WindowHeader>
      </View>
      <ScrollView
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 20 }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Artwork"
          accessibilityHint="Picks a new one from your photos"
          onPress={() => pickCover('photos')}
          style={({ pressed }) => pressed && styles.pressed}>
          <Image source={cover} contentFit="cover" transition={250} style={styles.cover} />
          {/* Photos kept in iCloud take a moment to download. */}
          {isBusy && (
            <View style={[styles.cover, styles.loading]}>
              <ActivityIndicator color={Brand.text} size="large" />
            </View>
          )}
        </Pressable>
        <View style={styles.sources}>
          <PillButton
            label="Choose photo"
            disabled={isBusy}
            onPress={() => pickCover('photos')}
          />
          <PillButton label="Choose file" disabled={isBusy} onPress={() => pickCover('files')} />
        </View>
        <Field
          label="Name"
          defaultValue={track.title}
          placeholder="Name of the song"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => artistField.current?.focus()}
          onChangeText={setTitle}
        />
        <Field
          ref={artistField}
          label="Artist"
          defaultValue={savedArtist}
          placeholder={UNKNOWN_ARTIST}
          returnKeyType="done"
          onChangeText={setArtist}
        />
      </ScrollView>
    </View>
  );
}

type FieldProps = ComponentProps<typeof TextInput> & { label: string };

/** The field keeps its own text, so fast typing is never overwritten. */
function Field({ label, ...props }: FieldProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor="rgba(255,255,255,0.35)"
        autoCapitalize="words"
        autoCorrect={false}
        clearButtonMode="while-editing"
        keyboardAppearance="dark"
        selectionColor={Brand.red}
        style={styles.input}
        {...props}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    overflow: 'hidden',
    backgroundColor: Brand.background,
  },
  header: {
    paddingBottom: 6,
  },
  content: {
    alignItems: 'center',
    paddingTop: 18,
    paddingHorizontal: 20,
  },
  cover: {
    width: 210,
    height: 210,
    borderRadius: 32,
    borderCurve: 'continuous',
  },
  loading: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  pressed: {
    opacity: 0.7,
  },
  sources: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
    marginBottom: 8,
  },
  field: {
    alignSelf: 'stretch',
    gap: 7,
    marginTop: 18,
  },
  label: {
    paddingHorizontal: 4,
    color: 'rgba(255,255,255,0.7)',
    fontSize: 14,
    fontWeight: '500',
  },
  input: {
    height: 50,
    paddingHorizontal: 16,
    paddingVertical: 0,
    borderRadius: 16,
    borderCurve: 'continuous',
    backgroundColor: 'rgba(255,255,255,0.12)',
    color: Brand.text,
    fontSize: 17,
  },
});
