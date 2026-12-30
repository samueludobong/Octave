import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';

export const PAGER_HEIGHT = 48;

/** Drag distance that takes over from a tap on the button underneath. */
const DRAG_THRESHOLD = 6;
/** Drag distance that switches page when released without a flick. */
const SWITCH_DISTANCE = PAGER_HEIGHT / 2;
/** Release speed, in points per second, that switches page however short the drag was. */
const FLICK_VELOCITY = 80;

/** Remainder that stays positive for negative values. */
function wrap(value: number, size: number) {
  'worklet';
  return ((value % size) + size) % size;
}

type PageProps = {
  index: number;
  turn: SharedValue<number>;
  isHorizontal: SharedValue<boolean>;
  width: number;
  children: ReactNode;
};

function Page({ index, turn, isHorizontal, width, children }: PageProps) {
  const animatedStyle = useAnimatedStyle(() => {
    // Pages from the center, from -1 to 1, so the hidden page always comes in behind the visible one.
    const offset = wrap(index - turn.get() + 1, 2) - 1;
    return {
      // Never quite 0, which would hide the other page from VoiceOver. It's clipped out of view anyway.
      opacity: Math.max(1 - Math.abs(offset), 0.02),
      transform: [
        { translateX: isHorizontal.get() ? offset * width : 0 },
        { translateY: isHorizontal.get() ? 0 : offset * PAGER_HEIGHT },
      ],
    };
  });
  return <Animated.View style={[styles.page, animatedStyle]}>{children}</Animated.View>;
}

type SwipePagerProps = {
  /** Follows the drag between the two pages, from 0 to 1. */
  page: SharedValue<number>;
  width: number;
  children: [ReactNode, ReactNode];
};

/** Two pages sharing one spot. A swipe up, down, left or right always brings in the other one. */
export function SwipePager({ page, width, children }: SwipePagerProps) {
  // Counts page turns without limit: up and left add, down and right subtract. Even is page 0.
  const turn = useSharedValue(0);
  const startTurn = useSharedValue(0);
  const isHorizontal = useSharedValue(false);

  useAnimatedReaction(
    () => 1 - Math.abs(1 - wrap(turn.get(), 2)),
    (current) => page.set(current)
  );

  const pan = usePanGesture({
    activeOffsetX: [-DRAG_THRESHOLD, DRAG_THRESHOLD],
    activeOffsetY: [-DRAG_THRESHOLD, DRAG_THRESHOLD],
    onActivate: (event) => {
      'worklet';
      startTurn.set(Math.round(turn.get()));
      isHorizontal.set(Math.abs(event.translationX) > Math.abs(event.translationY));
    },
    onUpdate: (event) => {
      'worklet';
      const dragged = isHorizontal.get()
        ? event.translationX / width
        : event.translationY / PAGER_HEIGHT;
      turn.set(startTurn.get() - Math.min(Math.max(dragged, -1), 1));
    },
    onDeactivate: (event) => {
      'worklet';
      const distance = isHorizontal.get() ? event.translationX : event.translationY;
      const velocity = isHorizontal.get() ? event.velocityX : event.velocityY;
      const isFlick = Math.abs(velocity) > FLICK_VELOCITY;
      // Flicking back the way it came cancels the switch.
      const isSwitching = isFlick
        ? velocity * distance > 0
        : Math.abs(distance) > SWITCH_DISTANCE;
      const target = startTurn.get() - (isSwitching ? Math.sign(distance) : 0);
      turn.set(
        withSpring(target, { duration: 300, dampingRatio: 1 }, (finished) => {
          // Rests the hidden page just above, close enough for VoiceOver to reach.
          if (finished) isHorizontal.set(false);
        })
      );
    },
  });

  return (
    <GestureDetector gesture={pan}>
      <View collapsable={false} style={[styles.pager, { width }]}>
        {children.map((child, index) => (
          <Page key={index} index={index} turn={turn} isHorizontal={isHorizontal} width={width}>
            {child}
          </Page>
        ))}
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  pager: {
    height: PAGER_HEIGHT,
    overflow: 'hidden',
  },
  page: {
    ...StyleSheet.absoluteFill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
