import { Image } from 'expo-image';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Brand } from '@/constants/brand';
import { usePlayer } from '@/context/player';
import { formatTime } from '@/utils/format-time';

export default function TrackInfoSheet() {
  const { track } = usePlayer();

  if (!track) return null;

  const details = [
    ['Album', track.album],
    ['Genre', track.genre],
    ['Released', track.year],
    ['Length', formatTime(track.durationSeconds)],
    ['Tempo', track.bpm && `${track.bpm} BPM`],
    ['Key', track.musicalKey],
    ['File', track.original.name],
  ].filter(([, value]) => value);

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Image source={track.cover} style={styles.cover} />
        <View style={styles.heading}>
          <Text accessibilityRole="header" numberOfLines={2} style={styles.title}>
            {track.title}
          </Text>
          <Text numberOfLines={1} style={styles.artist}>
            {track.artist}
          </Text>
        </View>
      </View>
      {details.map(([label, value]) => (
        <View key={label} accessible style={styles.row}>
          <Text style={styles.label}>{label}</Text>
          <Text numberOfLines={1} style={styles.value}>
            {value}
          </Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: 30,
    paddingBottom: 40,
    paddingHorizontal: 22,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 12,
  },
  cover: {
    width: 68,
    height: 68,
    borderRadius: 16,
    borderCurve: 'continuous',
  },
  heading: {
    flex: 1,
    gap: 3,
  },
  title: {
    color: Brand.text,
    fontSize: 19,
    fontWeight: '700',
  },
  artist: {
    color: Brand.red,
    fontSize: 15,
    fontWeight: '500',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 20,
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.14)',
  },
  label: {
    color: Brand.textMuted,
    fontSize: 15.5,
  },
  value: {
    flexShrink: 1,
    color: Brand.text,
    fontSize: 15.5,
    fontWeight: '500',
  },
});
