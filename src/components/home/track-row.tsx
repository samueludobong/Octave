import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { PlayBadge } from '@/components/home/play-badge';
import { Waveform } from '@/components/home/waveform';
import { Brand } from '@/constants/brand';
import { usePlaybackPosition } from '@/context/playback-position';
import type { Track } from '@/data/tracks';
import { formatTime } from '@/utils/format-time';

const WAVEFORM_HEIGHT = 22;

/** Split out so only the current row re-renders as the position moves. */
function CurrentWaveform({ track }: { track: Track }) {
  const { position } = usePlaybackPosition();
  return (
    <Waveform
      bars={track.waveform}
      height={WAVEFORM_HEIGHT}
      progress={position / track.durationSeconds}
    />
  );
}

type TrackRowProps = {
  track: Track;
  isCurrent: boolean;
  isPlaying: boolean;
  onPress: () => void;
};

export function TrackRow({ track, isCurrent, isPlaying, onPress }: TrackRowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${isPlaying ? 'Pause' : 'Play'} ${track.title} by ${track.artist}`}
      onPress={onPress}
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
      <View style={styles.meta}>
        {isCurrent ? (
          <CurrentWaveform track={track} />
        ) : (
          <Waveform bars={track.waveform} height={WAVEFORM_HEIGHT} progress={0} />
        )}
        <Text style={styles.time}>{formatTime(track.durationSeconds)}</Text>
      </View>
      <PlayBadge isPlaying={isPlaying} size={36} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  pressed: {
    backgroundColor: Brand.surface,
  },
  cover: {
    width: 56,
    height: 56,
    borderRadius: 14,
    borderCurve: 'continuous',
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
  artist: {
    color: Brand.textMuted,
    fontSize: 13.5,
  },
  meta: {
    width: 72,
    gap: 4,
  },
  time: {
    color: Brand.textMuted,
    fontSize: 11,
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
  },
});
