import { memo } from 'react';
import { StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  type SharedValue,
} from 'react-native-reanimated';

import { SoftFocus } from '@/components/now-playing/soft-focus';

/**
 * Copies averaged together to make the motion blur, as a camera would see it.
 * More are smoother, but each one is another layer of text to draw.
 */
const BLUR_SAMPLES = 10;
const GHOSTS = Array.from({ length: BLUR_SAMPLES - 1 }, (_, index) => index + 1);

const RESTING_SCALE = 0.92;
/** Blur on every line but the active one, in points. */
const RESTING_BLUR = 5;
/** How visible the other lines get while scrolling through them. */
const BROWSING_OPACITY = 0.6;

/** How blurred a line is, from 0 to 1. The first one waits to be sung without any, only dimmed. */
function getSoftness(index: number, focus: number) {
  'worklet';
  return Math.min(Math.abs(index - Math.max(focus, 0)), 1);
}

type GhostProps = { sample: number; smear: SharedValue<number>; text: string };

function Ghost({ sample, smear, text }: GhostProps) {
  const animatedStyle = useAnimatedStyle(() => {
    const length = smear.get();
    return {
      // Stacked at 1/2, 1/3, 1/4… every copy ends up counting the same.
      // They fade out as the move settles, leaving a single sharp line.
      opacity: Math.min(Math.abs(length) / 4, 1) / (sample + 1),
      transform: [{ translateY: (length * sample) / (BLUR_SAMPLES - 1) }],
    };
  });
  return <Animated.Text style={[styles.text, styles.ghost, animatedStyle]}>{text}</Animated.Text>;
}

type LyricLineProps = {
  index: number;
  text: string;
  /** Lines too far away to be seen only hold their place. */
  isNear: boolean;
  /** Line in focus, with fractions while moving between two. -1 before the first is sung. */
  focus: SharedValue<number>;
  /** From 0 to 1 while scrolling by hand, when every line turns sharp enough to read. */
  browsing: SharedValue<number>;
  /** Length of the motion blur in points. */
  smear: SharedValue<number>;
  onMeasure: (index: number, top: number) => void;
};

export const LyricLine = memo(function LyricLine({
  index,
  text,
  isNear,
  focus,
  browsing,
  smear,
  onMeasure,
}: LyricLineProps) {
  const animatedStyle = useAnimatedStyle(() => {
    const ahead = index - focus.get();
    const distance = Math.abs(ahead);
    const resting = interpolate(
      ahead,
      [-2, -1, 0, 1, 2, 3, 4],
      [0, 0.22, 1, 0.42, 0.28, 0.14, 0],
      Extrapolation.CLAMP
    );
    return {
      opacity: Math.max(resting, BROWSING_OPACITY * browsing.get()),
      transform: [
        { scale: interpolate(distance, [0, 1], [1, RESTING_SCALE], Extrapolation.CLAMP) },
      ],
    };
  });

  // Each line crossfades between a sharp and a blurred copy, so the blur itself never has to animate.
  const sharpStyle = useAnimatedStyle(() => ({
    opacity: Math.max(1 - getSoftness(index, focus.get()), browsing.get()),
  }));
  const softStyle = useAnimatedStyle(() => ({
    opacity: Math.min(getSoftness(index, focus.get()), 1 - browsing.get()),
  }));

  const measure = ({ nativeEvent: { layout } }: LayoutChangeEvent) =>
    onMeasure(index, layout.y);

  return (
    <Animated.View onLayout={measure} style={[styles.line, animatedStyle]}>
      <Animated.View style={sharpStyle}>
        <Text style={styles.text}>{text}</Text>
        {isNear &&
          GHOSTS.map((sample) => <Ghost key={sample} sample={sample} smear={smear} text={text} />)}
      </Animated.View>
      {isNear && (
        <Animated.View style={[styles.soft, softStyle]}>
          <SoftFocus radius={RESTING_BLUR}>
            <View style={styles.softContent}>
              <Text style={styles.text}>{text}</Text>
            </View>
          </SoftFocus>
        </Animated.View>
      )}
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  line: {
    paddingVertical: 8,
    transformOrigin: 'left center',
  },
  text: {
    color: '#fff',
    fontSize: 32,
    lineHeight: 38,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  ghost: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  soft: {
    ...StyleSheet.absoluteFill,
  },
  softContent: {
    flex: 1,
    paddingVertical: 8,
  },
});
