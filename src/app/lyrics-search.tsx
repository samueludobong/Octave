import { router, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { PillButton } from '@/components/pill-button';
import { SheetHeader } from '@/components/lyrics/sheet-header';
import { Brand } from '@/constants/brand';
import { useLibrary } from '@/context/library';
import {
  chooseLyrics,
  isSameLength,
  searchLyrics,
  suggestSearch,
  type LyricsMatch,
} from '@/data/lyrics';
import type { Track } from '@/data/tracks';
import { confirmReplacing } from '@/utils/confirm-replacing';
import { formatTime } from '@/utils/format-time';

type Search =
  | { status: 'loading' | 'failed' }
  | { status: 'done'; matches: LyricsMatch[] };

export default function LyricsSearchSheet() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { tracks } = useLibrary();
  // Stays on the song it was opened for, even if the player moves on to the next one.
  const track = tracks.find((candidate) => candidate.id === id);
  return track ? <LyricsSearch track={track} /> : null;
}

function LyricsSearch({ track }: { track: Track }) {
  const { title, durationSeconds } = track;
  const suggestion = suggestSearch(track);
  const [search, setSearch] = useState<Search>({ status: 'loading' });
  const latest = useRef(0);

  const run = async (text: string) => {
    const request = ++latest.current;
    let result: Search;
    try {
      const matches = await searchLyrics(text.trim());
      // Lyrics timed to a recording of the same length are the likeliest to line up.
      // Untimed ones can't follow the song at all, so they go last.
      const rank = (match: LyricsMatch) =>
        !match.lyrics.lines ? 2 : isSameLength(match.durationSeconds, durationSeconds) ? 0 : 1;
      result = { status: 'done', matches: matches.sort((a, b) => rank(a) - rank(b)) };
    } catch (error) {
      console.log('Lyrics search failed', error);
      result = { status: 'failed' };
    }
    if (request === latest.current) setSearch(result);
  };

  const submit = (text: string) => {
    if (!text.trim()) return;
    setSearch({ status: 'loading' });
    run(text);
  };

  const runFirst = useEffectEvent(() => run(suggestion));
  useEffect(() => {
    runFirst();
  }, []);

  const choose = (match: LyricsMatch) =>
    confirmReplacing(track.id, () => {
      chooseLyrics(track.id, match.lyrics);
      router.back();
    });

  return (
    // Kept as a real native view: flattened, its children break the form sheet's layout check.
    <View collapsable={false} style={styles.sheet}>
      <SheetHeader heading="Find lyrics" title={title} detail={formatTime(durationSeconds)}>
        <PillButton
          label="Edit"
          accessibilityLabel="Edit lyrics"
          onPress={() => router.push({ pathname: '/lyrics-edit', params: { id: track.id } })}
        />
      </SheetHeader>
      <View style={styles.field}>
        <SymbolView
          name={{ ios: 'magnifyingglass', android: 'search', web: 'search' }}
          size={17}
          tintColor={Brand.textMuted}
        />
        <TextInput
          // The field keeps its own text, so fast typing is never overwritten.
          defaultValue={suggestion}
          onSubmitEditing={({ nativeEvent }) => submit(nativeEvent.text)}
          accessibilityLabel="Song and artist"
          placeholder="Song and artist"
          placeholderTextColor={Brand.textMuted}
          returnKeyType="search"
          autoCorrect={false}
          clearButtonMode="while-editing"
          keyboardAppearance="dark"
          selectionColor={Brand.red}
          style={styles.input}
        />
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={styles.content}>
        {search.status === 'loading' && <ActivityIndicator color={Brand.red} style={styles.notice} />}
        {search.status === 'failed' && (
          <Text style={styles.notice}>Couldn’t search. Check your connection and try again.</Text>
        )}
        {search.status === 'done' && search.matches.length === 0 && (
          <Text style={styles.notice}>
            No lyrics found. Try just the title, or a different spelling.
          </Text>
        )}
        {search.status === 'done' &&
          search.matches.map((match) => (
            <Match
              key={match.id}
              match={match}
              fits={
                match.lyrics.lines !== null && isSameLength(match.durationSeconds, durationSeconds)
              }
              onPress={() => choose(match)}
            />
          ))}
      </ScrollView>
    </View>
  );
}

type MatchProps = { match: LyricsMatch; fits: boolean; onPress: () => void };

function Match({ match, fits, onPress }: MatchProps) {
  const { title, artist, album, durationSeconds } = match;
  const length = formatTime(durationSeconds);
  const isTimed = match.lyrics.lines !== null;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Use lyrics for ${title} by ${artist}, ${length}${fits ? ', same length as your song' : ''}${isTimed ? '' : ', not synced'}`}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <View style={styles.text}>
        <Text numberOfLines={1} style={styles.title}>
          {title}
        </Text>
        <Text numberOfLines={1} style={styles.detail}>
          {album ? `${artist} · ${album}` : artist}
        </Text>
      </View>
      {fits && (
        <SymbolView
          name={{ ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' }}
          size={15}
          tintColor={Brand.red}
        />
      )}
      <Text style={[styles.time, fits && styles.fits]}>{isTimed ? length : 'Not synced'}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  sheet: {
    flex: 1,
    paddingTop: 28,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 44,
    marginTop: 14,
    marginBottom: 8,
    marginHorizontal: 20,
    paddingHorizontal: 14,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  input: {
    flex: 1,
    height: '100%',
    padding: 0,
    color: Brand.text,
    fontSize: 16,
  },
  content: {
    paddingBottom: 40,
  },
  notice: {
    marginTop: 28,
    paddingHorizontal: 40,
    color: Brand.textMuted,
    fontSize: 15,
    lineHeight: 21,
    textAlign: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  pressed: {
    backgroundColor: Brand.hairline,
  },
  text: {
    flex: 1,
    gap: 2,
    marginRight: 6,
  },
  title: {
    color: Brand.text,
    fontSize: 16,
    fontWeight: '600',
  },
  detail: {
    color: Brand.textMuted,
    fontSize: 13.5,
  },
  time: {
    color: Brand.textMuted,
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  fits: {
    color: Brand.text,
  },
});
