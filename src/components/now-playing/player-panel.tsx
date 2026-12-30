import { Image } from 'expo-image';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { Glass } from '@/components/now-playing/glass';
import { IconButton } from '@/components/now-playing/icon-button';
import { Marquee } from '@/components/now-playing/marquee';
import { PlayButton } from '@/components/now-playing/play-button';
import { SeekBar } from '@/components/now-playing/seek-bar';
import { SwipeDownToClose } from '@/components/now-playing/swipe-down-to-close';
import type { Track } from '@/data/tracks';

const MUTED = 'rgba(255,255,255,0.6)';

type PlayerPanelProps = {
  track: Track;
  isPlaying: boolean;
  isLiked: boolean;
  onTogglePlay: () => void;
  onToggleLike: () => void;
  onPrevious: () => void;
  onNext: () => void;
  /** Reports where the song title row ends, measured from the top of the panel. */
  onTitleLayout: (bottom: number) => void;
};

export function PlayerPanel({
  track,
  isPlaying,
  isLiked,
  onTogglePlay,
  onToggleLike,
  onPrevious,
  onNext,
  onTitleLayout,
}: PlayerPanelProps) {
  return (
    <Glass tintColor="rgba(0,0,0,0.22)" style={styles.panel}>
      <View
        onLayout={({ nativeEvent: { layout } }) => onTitleLayout(layout.y + layout.height)}
        style={styles.trackRow}>
        <Image source={track.cover} style={styles.artistImage} transition={300} />
        <View style={styles.trackText}>
          <Marquee key={track.id} text={track.title} height={28} fade={11} textStyle={styles.title} />
          <Text numberOfLines={1} style={styles.artist}>
            {track.artist}
          </Text>
        </View>
      </View>

      <SeekBar duration={track.durationSeconds} />

      <SwipeDownToClose enabled={Platform.OS === 'ios'} style={styles.controls}>
        <IconButton
          icon={{ ios: 'nosign', android: 'block', web: 'block' }}
          label="Don't play this"
          color={MUTED}
          weight="light"
        />
        <IconButton
          icon={{ ios: 'backward.fill', android: 'fast_rewind', web: 'fast_rewind' }}
          label="Previous track"
          size={26}
          onPress={onPrevious}
        />
        <PlayButton
          isPlaying={isPlaying}
          iconSize={28}
          onPress={onTogglePlay}
          style={styles.playPill}
        />
        <IconButton
          icon={{ ios: 'forward.fill', android: 'fast_forward', web: 'fast_forward' }}
          label="Next track"
          size={26}
          onPress={onNext}
        />
        <IconButton
          icon={
            isLiked
              ? { ios: 'heart.fill', android: 'favorite', web: 'favorite' }
              : { ios: 'heart', android: 'favorite', web: 'favorite' }
          }
          label="Like"
          color={isLiked ? '#fff' : MUTED}
          weight="light"
          selected={isLiked}
          onPress={onToggleLike}
        />
      </SwipeDownToClose>
    </Glass>
  );
}

const styles = StyleSheet.create({
  panel: {
    marginHorizontal: 9,
    marginBottom: 9,
    padding: 14,
    paddingBottom: 20,
    borderRadius: 46,
    borderCurve: 'continuous',
  },
  trackRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  artistImage: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  trackText: {
    flex: 1,
    marginLeft: 3,
  },
  title: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  artist: {
    // Lines up with the title, which is inset by its fade.
    marginLeft: 11,
    marginTop: 2,
    color: MUTED,
    fontSize: 15,
    lineHeight: 20,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 9,
  },
  playPill: {
    width: 104,
    height: 66,
    borderRadius: 33,
  },
});
