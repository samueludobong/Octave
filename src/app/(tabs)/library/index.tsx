import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';

import { EmptyLibrary } from '@/components/songs/empty-library';
import { ImportStatus } from '@/components/songs/import-status';
import { LibraryRow } from '@/components/songs/library-row';
import { SongGlow } from '@/components/songs/song-glow';
import { SongsToolbar } from '@/components/songs/songs-toolbar';
import { Brand } from '@/constants/brand';
import { useLibrary } from '@/context/library';
import { usePlayer } from '@/context/player';
import { applySongView, searchTracks, type SongView } from '@/data/tracks';

/** Taller than the usual header because of the search bar. */
const SEARCH_HEADER_HEIGHT = 230;

export default function LibraryScreen() {
  const { tracks, toggleFavorite, deleteTrack } = useLibrary();
  const player = usePlayer();
  const [view, setView] = useState<SongView>('Recently Added');
  const [query, setQuery] = useState('');

  const isEmpty = tracks.length === 0;
  const shown = searchTracks(applySongView(tracks, view), query);

  return (
    <>
      <FlatList
        data={shown}
        keyExtractor={(track) => track.id}
        contentInsetAdjustmentBehavior="automatic"
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        style={styles.screen}
        ListHeaderComponent={
          <>
            {player.track && <SongGlow track={player.track} headerHeight={isEmpty ? undefined : SEARCH_HEADER_HEIGHT} />}
            {!isEmpty && (
              <View style={styles.header}>
                <View>
                  <Text accessibilityRole="header" style={styles.title}>
                    Library
                  </Text>
                  <Text style={styles.count}>
                    {shown.length} {shown.length === 1 ? 'song' : 'songs'}
                  </Text>
                </View>
                <Text style={styles.view}>{view}</Text>
              </View>
            )}
            <ImportStatus />
          </>
        }
        ListEmptyComponent={
          isEmpty ? (
            <EmptyLibrary />
          ) : (
            <Text style={styles.noResults}>
              {query.trim()
                ? `Nothing matches “${query.trim()}”`
                : 'Tap the star next to a song to add it to your favorites.'}
            </Text>
          )
        }
        renderItem={({ item: track }) => {
          const isCurrent = track.id === player.track?.id;
          return (
            <LibraryRow
              track={track}
              isCurrent={isCurrent}
              isPlaying={isCurrent && player.isPlaying}
              onPress={() => player.playTrack(track.id)}
              onToggleFavorite={() => toggleFavorite(track.id)}
              onEdit={() =>
                router.push({ pathname: '/edit-metadata', params: { id: track.id } })
              }
              onDelete={() => deleteTrack(track.id)}
            />
          );
        }}
      />

      <SongsToolbar view={view} onChangeView={setView} />
      {!isEmpty && (
        <Stack.SearchBar
          placeholder="Songs, artists, albums"
          placement="stacked"
          hideWhenScrolling={false}
          autoCapitalize="none"
          tintColor={Brand.red}
          onChangeText={(event) => setQuery(event.nativeEvent.text)}
          onCancelButtonPress={() => setQuery('')}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Brand.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 10,
  },
  title: {
    color: Brand.text,
    fontSize: 34,
    fontWeight: '800',
    letterSpacing: -0.6,
  },
  count: {
    marginTop: 2,
    color: Brand.textMuted,
    fontSize: 14,
  },
  view: {
    color: Brand.red,
    fontSize: 15,
    fontWeight: '600',
  },
  noResults: {
    paddingTop: 60,
    paddingHorizontal: 40,
    color: Brand.textMuted,
    fontSize: 16,
    lineHeight: 22,
    textAlign: 'center',
  },
});
