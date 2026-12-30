import { StyleSheet } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import type { Track } from '@/data/tracks';

// The suffixes are hex alpha: strongest in the corner, gone before the song list.
const glowGradient = ([main, second]: Track['glow']) =>
  `radial-gradient(circle at 0% 0%, ${main}A6, ${second}4D 45%, ${second}00 75%)`;

type SongGlowProps = {
  track: Track;
  /** How far to reach above the content, to sit behind the header and status bar. */
  headerHeight?: number;
};

/** The song's cover colors, shining from the top corner of the screen. */
export function SongGlow({ track, headerHeight = 160 }: SongGlowProps) {
  return (
    <Animated.View
      key={track.id}
      pointerEvents="none"
      entering={FadeIn.duration(400)}
      exiting={FadeOut.duration(400)}
      style={[
        styles.glow,
        {
          top: -headerHeight,
          height: headerHeight + 460,
          experimental_backgroundImage: glowGradient(track.glow),
        },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  glow: {
    position: 'absolute',
    left: 0,
    right: 0,
  },
});
