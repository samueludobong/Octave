import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { FeaturedTrack } from '@/components/home/featured-track';
import { TrackRow } from '@/components/home/track-row';
import { EmptyLibrary } from '@/components/songs/empty-library';
import { ImportStatus } from '@/components/songs/import-status';
import { SongsToolbar } from '@/components/songs/songs-toolbar';
import { Brand } from '@/constants/brand';
import { useLibrary } from '@/context/library';
import { usePlayer } from '@/context/player';
import { applySongView, type SongView } from '@/data/tracks';

export default function HomeScreen() {
  const { tracks } = useLibrary();
  const player = usePlayer();
  const [view, setView] = useState<SongView>('Recently Added');

  const shown = applySongView(tracks, view);

  return (
    <>
      <ScrollView contentInsetAdjustmentBehavior="automatic" style={styles.screen}>
        {player.track ? (
          <>
            <FeaturedTrack
              track={player.track}
              isPlaying={player.isPlaying}
              onPress={player.togglePlay}
            />
            <View style={styles.sectionHeader}>
              <Text accessibilityRole="header" style={styles.sectionTitle}>
                Browse your music
              </Text>
              <Text style={styles.view}>{view}</Text>
            </View>
          </>
        ) : (
          <EmptyLibrary />
        )}
        <ImportStatus />

        {shown.map((track) => {
          const isCurrent = track.id === player.track?.id;
          return (
            <TrackRow
              key={track.id}
              track={track}
              isCurrent={isCurrent}
              isPlaying={isCurrent && player.isPlaying}
              onPress={() => player.playTrack(track.id)}
            />
          );
        })}
        {tracks.length > 0 && shown.length === 0 && (
          <Text style={styles.noFavorites}>Star songs in your library to see them here.</Text>
        )}
      </ScrollView>

      <SongsToolbar view={view} onChangeView={setView} />
    </>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Brand.background,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 28,
    paddingBottom: 8,
  },
  sectionTitle: {
    color: Brand.text,
    fontSize: 21,
    fontWeight: '700',
  },
  view: {
    color: Brand.red,
    fontSize: 15,
    fontWeight: '600',
  },
  noFavorites: {
    paddingHorizontal: 20,
    paddingVertical: 14,
    color: Brand.textMuted,
    fontSize: 15,
  },
});
