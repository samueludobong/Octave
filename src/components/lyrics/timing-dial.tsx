import { MaskedView } from '@expo/ui/community/masked-view';
import { memo, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withDecay,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Brand } from '@/constants/brand';
import { formatOffset } from '@/utils/format-time';
import { tick } from '@/utils/haptics';

const HEIGHT = 58;
/** Length of a second along the dial, in points. */
const SECOND = 60;
/** The dial stops at every tenth of a second. */
const STEPS = 10;
const STEP = SECOND / STEPS;
const MARKS = Array.from({ length: STEPS }, (_, index) => index);
/** Seconds drawn on each side of the middle. More than fit, so a flick never runs out of them. */
const REACH = 6;
const EDGE_FADE = 44;
/** Sideways movement that turns the dial, and up or down movement that scrolls the sheet instead. */
const DRAG_THRESHOLD = 4;
const DRIFT_LIMIT = 12;
/** Release speed, in points per second, that keeps the dial turning. */
const FLICK_VELOCITY = 150;
/** Resting this long before letting go isn't a flick, whatever speed came before it. */
const REST_MS = 80;

/** One second of the dial, starting at its own mark. */
const Second = memo(function Second({ second, isLast }: { second: number; isLast: boolean }) {
  return (
    <View style={[styles.second, { left: second * SECOND }]}>
      {(isLast ? [0] : MARKS).map((mark) => (
        <View
          key={mark}
          style={[
            styles.mark,
            { left: mark * STEP - 0.75 },
            mark === 5 && styles.halfMark,
            mark === 0 && styles.secondMark,
          ]}
        />
      ))}
      <Text allowFontScaling={false} style={[styles.label, second === 0 && styles.zero]}>
        {second < 0 ? `−${-second}` : second > 0 ? `+${second}` : '0'}
      </Text>
    </View>
  );
});

type TimingDialProps = {
  /** In seconds. */
  value: number;
  /** The furthest it turns, both ways. */
  limit: number;
  onChange: (seconds: number) => void;
};

/** A ruler that slides under a fixed pointer. A flick covers many seconds, a nudge a tenth of one. */
export function TimingDial({ value, limit, onChange }: TimingDialProps) {
  const [width, setWidth] = useState(0);
  const end = limit * SECOND;

  /** How far the middle of the dial is from zero. */
  const place = useSharedValue(value * SECOND);
  const dragStart = useSharedValue(0);
  const lastMoveAt = useSharedValue(0);
  /** While a finger or its flick turns the dial, which sets the value instead of following it. */
  const isTurning = useSharedValue(false);
  const isCaught = useSharedValue(false);

  useEffect(() => {
    if (isTurning.get()) return;
    place.set(withTiming(value * SECOND, { duration: 240, easing: Easing.out(Easing.cubic) }));
  }, [value, isTurning, place]);

  const turnTo = (step: number) => {
    tick();
    onChange(step / STEPS);
  };
  useAnimatedReaction(
    () => Math.round(place.get() / STEP),
    (step, previous) => {
      if (previous !== null && step !== previous && isTurning.get()) scheduleOnRN(turnTo, step);
    }
  );

  // Ends the turn after the last of its steps has arrived, so an earlier one can't pull it back.
  const finish = (step: number) => {
    isTurning.set(false);
    onChange(step / STEPS);
  };
  const settle = () => {
    'worklet';
    const step = Math.round(place.get() / STEP);
    place.set(
      withTiming(step * STEP, { duration: 120 }, (finished) => {
        if (finished) scheduleOnRN(finish, step);
      })
    );
  };

  const pan = usePanGesture({
    activeOffsetX: [-DRAG_THRESHOLD, DRAG_THRESHOLD],
    failOffsetY: [-DRIFT_LIMIT, DRIFT_LIMIT],
    onBegin: () => {
      'worklet';
      if (!isTurning.get()) return;
      cancelAnimation(place);
      isCaught.set(true);
    },
    onActivate: (event) => {
      'worklet';
      cancelAnimation(place);
      isCaught.set(false);
      dragStart.set(place.get() + event.translationX);
    },
    onUpdate: (event) => {
      'worklet';
      isTurning.set(true);
      lastMoveAt.set(Date.now());
      place.set(Math.min(Math.max(dragStart.get() - event.translationX, -end), end));
    },
    onDeactivate: (event) => {
      'worklet';
      const isResting = Date.now() - lastMoveAt.get() > REST_MS;
      if (isResting || Math.abs(event.velocityX) < FLICK_VELOCITY) {
        settle();
        return;
      }
      isTurning.set(true);
      place.set(
        withDecay(
          { velocity: -event.velocityX, deceleration: 0.996, clamp: [-end, end] },
          (finished) => {
            if (finished) settle();
          }
        )
      );
    },
    onFinalize: () => {
      'worklet';
      // A touch that only stopped the flick.
      if (!isCaught.get()) return;
      isCaught.set(false);
      settle();
    },
  });

  const rulerStyle = useAnimatedStyle(() => ({ transform: [{ translateX: -place.get() }] }));

  const middle = Math.round(value);
  const seconds = Array.from({ length: 2 * REACH + 1 }, (_, index) => middle - REACH + index).filter(
    (second) => Math.abs(second) <= limit
  );

  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel="Lyrics timing"
      accessibilityValue={{ text: formatOffset(value) }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={({ nativeEvent }) =>
        onChange(value + (nativeEvent.actionName === 'increment' ? 1 : -1) / STEPS)
      }
      onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
      style={styles.dial}>
      <GestureDetector gesture={pan}>
        <View collapsable={false} style={StyleSheet.absoluteFill}>
          {width > 0 && (
            <MaskedView
              style={{ width, height: HEIGHT }}
              maskElement={
                <View
                  style={{
                    width,
                    height: HEIGHT,
                    experimental_backgroundImage: `linear-gradient(to right, transparent, black ${EDGE_FADE}px, black ${width - EDGE_FADE}px, transparent)`,
                  }}
                />
              }>
              <View style={{ width, height: HEIGHT }}>
                <Animated.View style={[styles.ruler, { left: width / 2 }, rulerStyle]}>
                  {seconds.map((second) => (
                    <Second key={second} second={second} isLast={second === limit} />
                  ))}
                </Animated.View>
              </View>
            </MaskedView>
          )}
          <View pointerEvents="none" style={styles.pointer} />
        </View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  dial: {
    flex: 1,
    height: HEIGHT,
  },
  ruler: {
    position: 'absolute',
    top: 0,
  },
  second: {
    position: 'absolute',
    top: 0,
  },
  mark: {
    position: 'absolute',
    top: 8,
    width: 1.5,
    height: 10,
    borderRadius: 1,
    backgroundColor: 'rgba(255,255,255,0.28)',
  },
  halfMark: {
    height: 15,
    backgroundColor: 'rgba(255,255,255,0.45)',
  },
  secondMark: {
    height: 22,
    backgroundColor: 'rgba(255,255,255,0.8)',
  },
  label: {
    position: 'absolute',
    top: 38,
    left: -24,
    width: 48,
    color: Brand.textMuted,
    fontSize: 12.5,
    lineHeight: 16,
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
  },
  zero: {
    color: Brand.text,
    fontWeight: '700',
  },
  pointer: {
    position: 'absolute',
    top: 0,
    left: '50%',
    width: 3,
    height: 34,
    marginLeft: -1.5,
    borderRadius: 1.5,
    backgroundColor: Brand.red,
    boxShadow: Brand.redGlow,
  },
});
