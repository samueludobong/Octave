import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { IconButton } from '@/components/now-playing/icon-button';
import { SongMenu } from '@/components/songs/song-menu';
import { Brand } from '@/constants/brand';
import type { Track } from '@/data/tracks';
import { formatTime } from '@/utils/format-time';

type LibraryRowProps = {
  track: Track;
  isCurrent: boolean;
  isPlaying: boolean;
  onPress: () => void;
  onToggleFavorite: () => void;
  onEdit: () => void;
  onDelete: () => void;
};

export function LibraryRow({
  track,
  isCurrent,
  isPlaying,
  onPress,
  onToggleFavorite,
  onEdit,
  onDelete,
}: LibraryRowProps) {
  const confirmDelete = () =>
    Alert.alert(
      `Delete “${track.title}”?`,
      'This removes it from Octave. Your original file stays where it is.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: onDelete },
      ]
    );

  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${isPlaying ? 'Pause' : 'Play'} ${track.title} by ${track.artist}${track.videoUri ? ', video available' : ''}`}
        onPress={onPress}
        style={({ pressed }) => [styles.song, pressed && styles.pressed]}>
        <View>
          <Image source={track.cover} style={styles.cover} />
          {isCurrent && (
            <View style={styles.coverOverlay}>
              <SymbolView
                name={
                  isPlaying
                    ? { ios: 'pause.fill', android: 'pause', web: 'pause' }
                    : { ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' }
                }
                size={20}
                tintColor="#fff"
              />
            </View>
          )}
        </View>
        <View style={styles.text}>
          <Text numberOfLines={1} style={[styles.title, isCurrent && styles.current]}>
            {track.title}
          </Text>
          <View style={styles.detailsRow}>
            {/* Only the artist gets cut short, so the rest always shows. */}
            <Text numberOfLines={1} style={[styles.details, styles.artist]}>
              {track.artist}
            </Text>
            <Text style={styles.details}> · {formatTime(track.durationSeconds)}</Text>
            {track.videoUri && (
              <Text style={styles.details}>
                {' · '}
                <Text style={styles.videoTag}>Video Available</Text>
              </Text>
            )}
          </View>
        </View>
      </Pressable>
      <IconButton
        icon={
          track.isFavorite
            ? { ios: 'star.fill', android: 'star', web: 'star' }
            : { ios: 'star', android: 'star_border', web: 'star_border' }
        }
        label={`Favorite ${track.title}`}
        size={20}
        color={track.isFavorite ? Brand.red : Brand.textMuted}
        selected={track.isFavorite}
        onPress={onToggleFavorite}
      />
      <SongMenu
        label={`More options for ${track.title}`}
        onEdit={onEdit}
        onDelete={confirmDelete}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: 8,
  },
  song: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingLeft: 20,
    paddingVertical: 9,
  },
  pressed: {
    opacity: 0.6,
  },
  cover: {
    width: 56,
    height: 56,
    borderRadius: 14,
    borderCurve: 'continuous',
  },
  coverOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    borderCurve: 'continuous',
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  text: {
    flex: 1,
    gap: 3,
  },
  title: {
    color: Brand.text,
    fontSize: 16,
    fontWeight: '600',
  },
  current: {
    color: Brand.red,
  },
  detailsRow: {
    flexDirection: 'row',
  },
  artist: {
    flexShrink: 1,
  },
  videoTag: {
    color: Brand.red,
    fontWeight: '600',
  },
  details: {
    color: Brand.textMuted,
    fontSize: 13.5,
    fontVariant: ['tabular-nums'],
  },
});
