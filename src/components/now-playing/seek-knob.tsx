import { StyleSheet } from 'react-native';
import Animated, {
  interpolate,
  useAnimatedStyle,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { Glass } from '@/components/now-playing/glass';

/** Size while dragging. At rest the knob is scaled down from this. */
const KNOB_WIDTH = 46;
const KNOB_HEIGHT = 30;
const RESTING_SCALE = 0.55;

type SeekKnobProps = {
  /** Horizontal center, in points from the start of the bar. */
  x: number;
  /** Vertical center of the bar. */
  y: number;
  /** The knob stays within this width instead of hanging off the ends of the bar. */
  barWidth: number;
  /** Fades in and out. */
  isVisible: boolean;
  /** 0 at rest, 1 while dragging. */
  grab: SharedValue<number>;
};

/** Like the system slider's knob: solid white at rest, growing into Liquid Glass while dragged. */
export function SeekKnob({ x, y, barWidth, isVisible, grab }: SeekKnobProps) {
  const knobStyle = useAnimatedStyle(() => {
    const scale = interpolate(grab.get(), [0, 1], [RESTING_SCALE, 1]);
    const margin = (KNOB_WIDTH * scale) / 2;
    const center = Math.min(Math.max(x, margin), barWidth - margin);
    return {
      transform: [{ translateX: center - KNOB_WIDTH / 2 }, { scale }],
    };
  });
  const fadeStyle = useAnimatedStyle(() => ({
    opacity: withTiming(isVisible ? 1 : 0, { duration: 300 }),
  }));
  // Fades the white cover rather than the glass, which doesn't render when it's see-through.
  const coverStyle = useAnimatedStyle(() => ({ opacity: 1 - grab.get() }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.knob, { top: y - KNOB_HEIGHT / 2 }, knobStyle, fadeStyle]}>
      <Glass fallbackColor="rgba(255,255,255,0.35)" style={styles.fill} />
      <Animated.View style={[styles.fill, styles.cover, coverStyle]} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  knob: {
    position: 'absolute',
    left: 0,
    width: KNOB_WIDTH,
    height: KNOB_HEIGHT,
  },
  fill: {
    ...StyleSheet.absoluteFill,
    borderRadius: KNOB_HEIGHT / 2,
  },
  cover: {
    backgroundColor: '#fff',
    boxShadow: '0 1px 6px rgba(0,0,0,0.3)',
  },
});
