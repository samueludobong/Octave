import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeInDown, FadeOut, FadeOutUp } from 'react-native-reanimated';

import { useActiveLine } from '@/components/now-playing/use-active-line';
import { useSound } from '@/context/sound';
import type { LyricLine } from '@/utils/lyric-lines';

type CaptionProps = { isOnVideo?: boolean; children: string };

function Caption({ isOnVideo = false, children }: CaptionProps) {
  return (
    <Text numberOfLines={2} style={[styles.text, isOnVideo && styles.onVideo]}>
      {children}
    </Text>
  );
}

const PLACES = { top: 'flex-start', center: 'center', bottom: 'flex-end' } as const;

type MiniLyricProps = {
  lines: LyricLine[];
  /** Where a line that doesn't fill the height goes. */
  align?: keyof typeof PLACES;
  /** Puts a dark strip behind the words, so they can be read on any picture. */
  isOnVideo?: boolean;
  style: StyleProp<ViewStyle>;
};

/** The line being sung, small enough to sit under the cover. */
export function MiniLyric({ lines, align = 'top', isOnVideo, style }: MiniLyricProps) {
  const active = useActiveLine(lines);
  const { tempo } = useSound();

  return (
    <Animated.View exiting={FadeOut.duration(120)} pointerEvents="none" style={style}>
      <Animated.View
        key={active}
        entering={FadeInDown.duration(260 / tempo)}
        exiting={FadeOutUp.duration(180 / tempo)}
        style={[styles.line, { justifyContent: PLACES[align] }]}>
        {/* Nothing before the first line. */}
        {active >= 0 && <Caption isOnVideo={isOnVideo}>{lines[active].text}</Caption>}
      </Animated.View>
    </Animated.View>
  );
}

/** Shown under the cover when there are lyrics that can't follow the song. */
export function LyricsHint({ style }: { style: StyleProp<ViewStyle> }) {
  return (
    <View pointerEvents="none" style={style}>
      <Caption>Tap cover art to view lyrics</Caption>
    </View>
  );
}

const styles = StyleSheet.create({
  // Overlaps the line it replaces while they swap.
  line: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
  },
  text: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '300',
    textAlign: 'center',
  },
  onVideo: {
    overflow: 'hidden',
    paddingVertical: 5,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderCurve: 'continuous',
    backgroundColor: 'rgba(0,0,0,0.5)',
    color: '#fff',
  },
});
