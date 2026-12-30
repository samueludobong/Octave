import { useLayoutEffect, useRef, useState } from 'react';
import { useWindowDimensions } from 'react-native';
import { usePanGesture } from 'react-native-gesture-handler';
import { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { usePlayer } from '@/context/player';

/** Sideways movement that starts a swipe, and up or down movement that means it isn't one. */
const DRAG_THRESHOLD = 10;
const DRIFT_LIMIT = 16;
/** Share of the screen's width that changes the song when let go without a flick. */
const CHANGE_SHARE = 0.28;
/** Release speed, in points per second, that changes the song however short the swipe was. */
const FLICK_VELOCITY = 450;
const LEAVE_MS = 160;

type Step = 1 | -1;

/** Swiping left plays the next song and swiping right the previous one, following the finger. */
export function useSongSwipe() {
  const { width } = useWindowDimensions();
  const { track, queue, next, previous } = usePlayer();
  const trackId = track?.id;
  const offset = useSharedValue(0);
  const isLeaving = useSharedValue(false);

  const arrivingFrom = useRef<Step | null>(null);
  const [isArriving, setIsArriving] = useState(false);

  const change = (step: Step) => {
    arrivingFrom.current = step;
    setIsArriving(true);
    if (step === 1) next();
    else previous();
  };

  // The new song comes in from the side the finger is moving away from.
  useLayoutEffect(() => {
    const step = arrivingFrom.current;
    if (step === null) return;
    arrivingFrom.current = null;
    offset.set(step * width);
    offset.set(
      withSpring(0, { duration: 380, dampingRatio: 0.95 }, () => {
        isLeaving.set(false);
        scheduleOnRN(setIsArriving, false);
      })
    );
  }, [trackId, width, offset, isLeaving]);

  const pan = usePanGesture({
    enabled: queue.length > 0,
    activeOffsetX: [-DRAG_THRESHOLD, DRAG_THRESHOLD],
    failOffsetY: [-DRIFT_LIMIT, DRIFT_LIMIT],
    onUpdate: (event) => {
      'worklet';
      if (!isLeaving.get()) offset.set(event.translationX);
    },
    onDeactivate: (event) => {
      'worklet';
      if (isLeaving.get()) return;
      const { translationX: distance, velocityX: velocity } = event;
      // Flicking back the way it came cancels the change.
      const isChanging =
        !event.canceled &&
        (Math.abs(velocity) > FLICK_VELOCITY
          ? velocity * distance > 0
          : Math.abs(distance) > width * CHANGE_SHARE);
      if (!isChanging) {
        offset.set(withSpring(0, { duration: 350, dampingRatio: 0.9 }));
        return;
      }
      isLeaving.set(true);
      const step = distance < 0 ? 1 : -1;
      offset.set(
        withTiming(-step * width, { duration: LEAVE_MS }, () => {
          scheduleOnRN(change, step);
        })
      );
    },
  });

  const swipeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: offset.get() }] }));

  return { pan, swipeStyle, isArriving };
}
