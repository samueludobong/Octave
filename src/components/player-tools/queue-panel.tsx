import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Brand } from '@/constants/brand';
import { usePlayer } from '@/context/player';
import { formatTime } from '@/utils/format-time';

export function QueuePanel() {
  const { track: current, queue, isPlaying, playTrack } = usePlayer();

  return (
    <ScrollView contentContainerStyle={styles.content}>
      {[...(current ? [current] : []), ...queue].map((track) => {
        const isCurrent = track.id === current?.id;
        return (
          <Pressable
            key={track.id}
            accessibilityRole="button"
            accessibilityLabel={`${isCurrent && isPlaying ? 'Pause' : 'Play'} ${track.title} by ${track.artist}`}
            onPress={() => playTrack(track.id)}
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
            <Image source={track.cover} style={styles.cover} />
            <View style={styles.text}>
              <Text numberOfLines={1} style={[styles.title, isCurrent && styles.current]}>
                {track.title}
              </Text>
              <Text numberOfLines={1} style={styles.artist}>
                {track.artist}
              </Text>
            </View>
            {isCurrent ? (
              <SymbolView
                name={
                  isPlaying
                    ? { ios: 'pause.fill', android: 'pause', web: 'pause' }
                    : { ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' }
                }
                size={18}
                tintColor={Brand.red}
              />
            ) : (
              <Text style={styles.time}>{formatTime(track.durationSeconds)}</Text>
            )}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: 40,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  pressed: {
    backgroundColor: Brand.hairline,
  },
  cover: {
    width: 46,
    height: 46,
    borderRadius: 11,
    borderCurve: 'continuous',
  },
  text: {
    flex: 1,
    gap: 2,
  },
  title: {
    color: Brand.text,
    fontSize: 16,
    fontWeight: '600',
  },
  current: {
    color: Brand.red,
  },
  artist: {
    color: Brand.textMuted,
    fontSize: 13.5,
  },
  time: {
    color: Brand.textMuted,
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
});
