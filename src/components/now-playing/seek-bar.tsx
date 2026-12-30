import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { useSharedValue, withSpring } from 'react-native-reanimated';

import { SeekKnob } from '@/components/now-playing/seek-knob';
import {
  usePlaybackPosition,
  type LoopPoint,
  type LoopTarget,
} from '@/context/playback-position';
import { formatTime } from '@/utils/format-time';
import { bump } from '@/utils/haptics';

/** Covers the bar and the drops hanging from it. */
const TOUCH_HEIGHT = 44;
const TOP_MARGIN = 10;
const TIMES_HEIGHT = 16;
/** The times tuck in under the bar, where only the drops reach. */
const TIMES_OVERLAP = 3;
export const SEEK_BAR_HEIGHT = TOP_MARGIN + TOUCH_HEIGHT - TIMES_OVERLAP + TIMES_HEIGHT;
const BAR_HEIGHT = 4.5;
const BAR_TOP = 15.75;
const BAR_BOTTOM = BAR_TOP + BAR_HEIGHT;
const DROP_SIZE = 17;
/** From a drop's tip to the center of its round end. */
const DROP_REACH = DROP_SIZE * Math.SQRT1_2;
/** How far to either side of a drop's center still grabs it. */
const DROP_GRAB_RADIUS = 20;
/** Narrowest the loop section gets as a drag target. */
const MIN_SECTION_GRAB_WIDTH = 24;
/** How long to hold the loop section before it can be carried. */
const SECTION_HOLD_MS = 350;
/** How much the section thickens on each side while it's carried. */
const CARRIED_GROWTH = 2.5;
/** Moving further than this before the hold is up scrubs instead. */
const HOLD_SLOP = 8;
/** The knob fades in here, once it has room at the start of the bar. */
const KNOB_START_SECONDS = 3;
const ACCESSIBILITY_STEP_SECONDS = 5;

/** How far each drop swings away from the other, in degrees, so close ones don't overlap. */
function getDropTilt(gap: number) {
  const overlap = Math.max(DROP_SIZE + 1 - gap, 0);
  return (Math.asin(Math.min(overlap / (2 * DROP_REACH), Math.SQRT1_2)) * 180) / Math.PI;
}

/** A drop hanging from the bar: a circle with one square corner, turned so the corner points up. */
function LoopMarker({ label, left, tilt }: { label: 'A' | 'B'; left: number; tilt: number }) {
  const angle = 45 + tilt;
  return (
    <View
      pointerEvents="none"
      style={[styles.drop, { left, transform: [{ rotate: `${angle}deg` }] }]}>
      <Text
        allowFontScaling={false}
        style={[styles.dropLabel, { transform: [{ rotate: `${-angle}deg` }] }]}>
        {label}
      </Text>
    </View>
  );
}

type SeekBarProps = {
  duration: number;
  /** Called with where the song goes on from, once the finger lets go. */
  onSeek?: (seconds: number) => void;
};

export function SeekBar({ duration, onSeek }: SeekBarProps) {
  const {
    position,
    loop,
    seek,
    isScrubbing,
    setIsScrubbing,
    moveLoop,
    dropLoop,
  } = usePlaybackPosition();
  const [width, setWidth] = useState(0);

  const toX = (seconds: number) => (seconds / duration) * width;
  const tilt =
    loop.start !== null && loop.end !== null ? getDropTilt(toX(loop.end - loop.start)) : 0;

  /** What's being dragged besides the position, and how far from its left edge or tip. */
  const grabbed = useRef<{
    target: LoopTarget;
    offset: number;
  } | null>(null);
  /** A touch on the loop section that isn't a hold or a swipe yet. */
  const hold = useRef<{
    timer: ReturnType<typeof setTimeout>;
    startX: number;
    startY: number;
  } | null>(null);
  const [isCarryingSection, setIsCarryingSection] = useState(false);
  /** 1 while dragging the position, which turns the knob to glass. */
  const knobGrab = useSharedValue(0);

  // Closing the player mid-drag mustn't leave playback on hold.
  useEffect(
    () => () => {
      if (hold.current) clearTimeout(hold.current.timer);
      setIsScrubbing(false);
    },
    [setIsScrubbing]
  );

  /** The closest drop under a touch below the bar, if any. */
  const findDrop = (x: number, y: number) => {
    if (y < BAR_BOTTOM) return null;
    const lean = Math.sin((tilt * Math.PI) / 180) * DROP_REACH;
    const drops: { point: LoopPoint; tip: number; center: number }[] = [];
    if (loop.start !== null) {
      drops.push({
        point: 'start',
        tip: toX(loop.start),
        center: toX(loop.start) - lean,
      });
    }
    if (loop.end !== null) {
      drops.push({
        point: 'end',
        tip: toX(loop.end),
        center: toX(loop.end) + lean,
      });
    }
    const [closest] = drops
      .filter(({ center }) => Math.abs(x - center) <= DROP_GRAB_RADIUS)
      .sort((a, b) => Math.abs(x - a.center) - Math.abs(x - b.center));
    return closest ? { target: closest.point, offset: x - closest.tip } : null;
  };

  /** The section between A and B, if the touch is on it. */
  const findSection = (x: number) => {
    if (loop.start === null || loop.end === null) return null;
    const left = toX(loop.start);
    const right = toX(loop.end);
    const margin = Math.max(MIN_SECTION_GRAB_WIDTH - (right - left), 0) / 2;
    if (x < left - margin || x > right + margin) return null;
    return { target: 'section' as const, offset: x - left };
  };

  const followTouch = (x: number, isRelease = false) => {
    if (width === 0) return;
    if (!grabbed.current) {
      const seconds = Math.min(Math.max(x / width, 0), 1) * duration;
      seek(seconds);
      if (isRelease) onSeek?.(seconds);
      return;
    }
    const { target, offset } = grabbed.current;
    const seconds = ((x - offset) / width) * duration;
    // A changed loop plays from its beginning.
    if (isRelease) dropLoop(target, seconds);
    else moveLoop(target, seconds);
  };

  const startScrubbing = () => {
    setIsScrubbing(true);
    knobGrab.set(withSpring(1, { duration: 350, dampingRatio: 0.65 }));
  };

  const cancelHold = () => {
    if (hold.current) clearTimeout(hold.current.timer);
    hold.current = null;
  };

  const pan = usePanGesture({
    minDistance: 0,
    runOnJS: true,
    onBegin: (event) => {
      cancelHold();
      grabbed.current = findDrop(event.x, event.y);
      const section = grabbed.current ? null : findSection(event.x);
      if (section) {
        const timer = setTimeout(() => {
          hold.current = null;
          grabbed.current = section;
          setIsCarryingSection(true);
          bump();
        }, SECTION_HOLD_MS);
        hold.current = { timer, startX: event.x, startY: event.y };
        return;
      }
      if (!grabbed.current) startScrubbing();
      followTouch(event.x);
    },
    onUpdate: (event) => {
      if (hold.current) {
        if (Math.abs(event.x - hold.current.startX) < HOLD_SLOP) return;
        cancelHold();
        startScrubbing();
      }
      followTouch(event.x);
    },
    // iOS sends no updates for the first few points of a drag, so catch small nudges on release.
    onFinalize: (event) => {
      // Swiping the player closed from the section isn't a tap on it.
      const isSwipeDown =
        hold.current !== null && Math.abs(event.y - hold.current.startY) > HOLD_SLOP;
      cancelHold();
      setIsScrubbing(false);
      setIsCarryingSection(false);
      knobGrab.set(withSpring(0, { duration: 400, dampingRatio: 0.8 }));
      if (!isSwipeDown) followTouch(event.x, true);
    },
  });

  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel="Playback position"
      accessibilityValue={{
        text: `${formatTime(position)} of ${formatTime(duration)}`,
      }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(event) => {
        const direction = event.nativeEvent.actionName === 'increment' ? 1 : -1;
        const seconds = position + direction * ACCESSIBILITY_STEP_SECONDS;
        seek(seconds);
        onSeek?.(seconds);
      }}
      style={styles.container}>
      <GestureDetector gesture={pan}>
        <View
          collapsable={false}
          onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
          style={styles.touchArea}>
          <View style={styles.bar}>
            <View style={[styles.fill, { width: toX(position) }]} />
            {loop.start !== null && loop.end !== null && (
              <View
                style={[
                  styles.loopRange,
                  { left: toX(loop.start), width: toX(loop.end - loop.start) },
                ]}
              />
            )}
          </View>
          {isCarryingSection && loop.start !== null && loop.end !== null && (
            <View
              pointerEvents="none"
              style={[
                styles.carriedSection,
                { left: toX(loop.start), width: toX(loop.end - loop.start) },
              ]}
            />
          )}
          {loop.start !== null && <LoopMarker label="A" left={toX(loop.start)} tilt={tilt} />}
          {loop.end !== null && <LoopMarker label="B" left={toX(loop.end)} tilt={-tilt} />}
          {width > 0 && (
            <SeekKnob
              x={toX(position)}
              y={BAR_TOP + BAR_HEIGHT / 2}
              barWidth={width}
              isVisible={isScrubbing || position >= KNOB_START_SECONDS}
              grab={knobGrab}
            />
          )}
        </View>
      </GestureDetector>
      <View style={styles.times}>
        <Text style={styles.time}>{formatTime(position)}</Text>
        <Text style={styles.time}>{formatTime(duration)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: TOP_MARGIN,
  },
  touchArea: {
    height: TOUCH_HEIGHT,
    paddingTop: BAR_TOP,
  },
  bar: {
    height: BAR_HEIGHT,
    borderRadius: BAR_HEIGHT / 2,
    backgroundColor: 'rgba(255,255,255,0.16)',
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: BAR_HEIGHT / 2,
    backgroundColor: '#fff',
  },
  loopRange: {
    position: 'absolute',
    height: '100%',
    backgroundColor: '#fff',
    opacity: 0.4,
  },
  carriedSection: {
    position: 'absolute',
    top: BAR_TOP - CARRIED_GROWTH,
    height: BAR_HEIGHT + CARRIED_GROWTH * 2,
    borderRadius: BAR_HEIGHT / 2 + CARRIED_GROWTH,
    backgroundColor: '#fff',
  },
  drop: {
    position: 'absolute',
    top: BAR_BOTTOM,
    width: DROP_SIZE,
    height: DROP_SIZE,
    borderRadius: DROP_SIZE / 2,
    borderTopLeftRadius: 0,
    transformOrigin: 'top left',
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dropLabel: {
    color: '#000',
    fontSize: 10.5,
    lineHeight: 13,
    fontWeight: '800',
  },
  times: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: -TIMES_OVERLAP,
  },
  time: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 12.5,
    lineHeight: TIMES_HEIGHT,
    fontVariant: ['tabular-nums'],
  },
});
