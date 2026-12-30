import { Image } from 'expo-image';
import { Link } from 'expo-router';
import { NativeTabs } from 'expo-router/native-tabs';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { IconButton } from '@/components/now-playing/icon-button';
import { Brand } from '@/constants/brand';
import { usePlayer } from '@/context/player';

/**
 * Collapsed player for the native tab bar accessory. The system supplies the glass
 * and renders one copy per placement, so all state lives in PlayerProvider.
 */
export function MiniPlayer() {
  const placement = NativeTabs.BottomAccessory.usePlacement();
  const { track, isPlaying, togglePlay, next } = usePlayer();
  const isInline = placement === 'inline';

  if (!track) {
    return (
      <View style={styles.empty}>
        <Text style={styles.artist}>Not playing</Text>
      </View>
    );
  }

  return (
    <View style={styles.bar}>
      <Link href="/player" asChild>
        <Link.AppleZoom>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Open player, ${track.title} by ${track.artist}`}
            style={styles.track}>
            <Image source={track.cover} style={styles.cover} />
            <View style={styles.text}>
              <Text numberOfLines={1} style={styles.title}>
                {track.title}
              </Text>
              <Text numberOfLines={1} style={styles.artist}>
                {track.artist}
              </Text>
            </View>
          </Pressable>
        </Link.AppleZoom>
      </Link>
      <IconButton
        icon={
          isPlaying
            ? { ios: 'pause.fill', android: 'pause', web: 'pause' }
            : { ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' }
        }
        label={isPlaying ? 'Pause' : 'Play'}
        size={20}
        onPress={togglePlay}
      />
      {!isInline && (
        <IconButton
          icon={{ ios: 'forward.fill', android: 'fast_forward', web: 'fast_forward' }}
          label="Next track"
          size={24}
          onPress={next}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: 8,
  },
  empty: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  track: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'stretch',
    gap: 9,
    paddingLeft: 16,
  },
  cover: {
    width: 31,
    height: 31,
    borderRadius: 7,
    borderCurve: 'continuous',
  },
  text: {
    flex: 1,
  },
  title: {
    color: Brand.text,
    fontSize: 13.5,
    fontWeight: '600',
  },
  artist: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 12,
  },
});
