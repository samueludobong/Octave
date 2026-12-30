import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  Easing,
  FadeIn,
  FadeOut,
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withDecay,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { FadedEdges } from '@/components/now-playing/faded-edges';
import { LyricLine } from '@/components/now-playing/lyric-line';
import { useActiveLine } from '@/components/now-playing/use-active-line';
import { usePlaybackPosition } from '@/context/playback-position';
import { useSound } from '@/context/sound';
import { tick } from '@/utils/haptics';
import type { LyricLine as Line } from '@/utils/lyric-lines';

/** Where the active line sits, in points from the top. Leaves room for the last line above it. */
const ACTIVE_TOP = 46;
const BOTTOM_FADE = 80;
/** At normal speed. Slower songs change lines more slowly, and faster ones more quickly. */
const SWITCH_MS = 480;
/** Lining up with the nearest line after scrolling. */
const SETTLE_MS = 220;
/** How many lines can be seen before and after the active one while moving. */
const LINES_BEFORE = 2;
const LINES_AFTER = 4;
/** Longer jumps, such as seeking, start this many lines away instead of running through them all. */
const MAX_TRAVEL = 2;
/** Blur length at full speed, as a share of the distance moved. */
const SMEAR = 0.32;
const MAX_SMEAR = 20;
/** Vertical movement that starts a scroll. */
const DRAG_THRESHOLD = 6;
/** Release speed, in points per second, that keeps the lyrics rolling. */
const FLICK_VELOCITY = 200;
/** Resting this long before letting go isn't a flick, whatever speed came before it. */
const REST_MS = 80;

/** Distance to a line's top, where 2.5 is halfway from the third line to the fourth. */
function getTop(tops: number[], line: number) {
  'worklet';
  const index = Math.min(Math.max(line, 0), tops.length - 1);
  const above = tops[Math.floor(index)];
  return above + (tops[Math.ceil(index)] - above) * (index % 1);
}

/** The reverse of `getTop`. */
function getLine(tops: number[], top: number) {
  'worklet';
  const below = tops.findIndex((candidate) => candidate > top);
  if (below === -1) return tops.length - 1;
  if (below === 0) return 0;
  return below - 1 + (top - tops[below - 1]) / (tops[below] - tops[below - 1]);
}

type SyncedLyricsProps = {
  lines: Line[];
  /** Space at each side. Blurred lines spill into it instead of being cut off. */
  margin: number;
  style?: StyleProp<ViewStyle>;
};

/**
 * Lyrics that follow the song, keeping the line being sung near the top.
 * Scrolling through them jumps the song to the line they stop on.
 */
export function SyncedLyrics({ lines, margin, style }: SyncedLyricsProps) {
  const { seek } = usePlaybackPosition();
  const { tempo } = useSound();
  const active = useActiveLine(lines);
  // Line under the finger while scrolling. The song plays on until it's let go.
  const [browsed, setBrowsed] = useState<number | null>(null);
  const current = browsed ?? active;

  /** Top of every line, from the top of the first. Empty until they've all been measured. */
  const tops = useSharedValue<number[]>([]);
  const measured = useRef<number[]>([]);
  const onMeasure = useCallback(
    (index: number, top: number) => {
      measured.current[index] = top;
      if (Object.keys(measured.current).length === lines.length) {
        tops.set([...measured.current]);
      }
    },
    [tops, lines.length]
  );

  const from = useSharedValue(active);
  const to = useSharedValue(active);
  const progress = useSharedValue(1);

  useEffect(() => {
    if (to.get() === active) return;
    const now = from.get() + (to.get() - from.get()) * progress.get();
    from.set(Math.min(Math.max(now, active - MAX_TRAVEL), active + MAX_TRAVEL));
    to.set(active);
    progress.set(0);
    progress.set(
      withTiming(1, { duration: SWITCH_MS / tempo, easing: Easing.inOut(Easing.cubic) })
    );
  }, [active, from, progress, tempo, to]);

  const isBrowsing = useSharedValue(false);
  const browsing = useSharedValue(0);
  /** Scrolled distance, while browsing. */
  const scrolled = useSharedValue(0);
  const dragStart = useSharedValue(0);
  const lastMoveAt = useSharedValue(0);
  const isRolling = useSharedValue(false);
  const isCaught = useSharedValue(false);

  const focus = useDerivedValue(() =>
    isBrowsing.get()
      ? getLine(tops.get(), scrolled.get())
      : from.get() + (to.get() - from.get()) * progress.get()
  );

  const browse = (index: number, isFirst: boolean) => {
    setBrowsed(index);
    if (!isFirst) tick();
  };
  useAnimatedReaction(
    () => (isBrowsing.get() ? Math.round(focus.get()) : null),
    (index, previous) => {
      if (index !== null && index !== previous) scheduleOnRN(browse, index, previous === null);
    }
  );

  const settle = (line: number) => {
    const index = Math.round(line);
    from.set(line);
    to.set(index);
    progress.set(0);
    progress.set(withTiming(1, { duration: SETTLE_MS, easing: Easing.out(Easing.cubic) }));
    isBrowsing.set(false);
    browsing.set(withTiming(0, { duration: SWITCH_MS }));
    setBrowsed(null);
    seek(lines[index].start);
  };

  // Stops a roll from ending on the next song.
  useEffect(() => () => cancelAnimation(scrolled), [scrolled]);

  const pan = usePanGesture({
    activeOffsetY: [-DRAG_THRESHOLD, DRAG_THRESHOLD],
    onBegin: () => {
      'worklet';
      if (!isRolling.get()) return;
      cancelAnimation(scrolled);
      isRolling.set(false);
      isCaught.set(true);
    },
    onActivate: (event) => {
      'worklet';
      if (tops.get().length === 0) return;
      isCaught.set(false);
      const top = isBrowsing.get() ? scrolled.get() : getTop(tops.get(), focus.get());
      scrolled.set(top);
      dragStart.set(top + event.translationY);
      isBrowsing.set(true);
      browsing.set(withTiming(1, { duration: 200 }));
    },
    onUpdate: (event) => {
      'worklet';
      if (!isBrowsing.get()) return;
      lastMoveAt.set(Date.now());
      const end = tops.get()[tops.get().length - 1];
      scrolled.set(Math.min(Math.max(dragStart.get() - event.translationY, 0), end));
    },
    onDeactivate: (event) => {
      'worklet';
      if (!isBrowsing.get()) return;
      const all = tops.get();
      const isResting = Date.now() - lastMoveAt.get() > REST_MS;
      if (isResting || Math.abs(event.velocityY) < FLICK_VELOCITY) {
        scheduleOnRN(settle, getLine(all, scrolled.get()));
        return;
      }
      isRolling.set(true);
      scrolled.set(
        withDecay(
          { velocity: -event.velocityY, deceleration: 0.995, clamp: [0, all[all.length - 1]] },
          (finished) => {
            if (!finished) return;
            isRolling.set(false);
            scheduleOnRN(settle, getLine(tops.get(), scrolled.get()));
          }
        )
      );
    },
    onFinalize: () => {
      'worklet';
      // A touch that only stopped the roll.
      if (!isCaught.get()) return;
      isCaught.set(false);
      scheduleOnRN(settle, getLine(tops.get(), scrolled.get()));
    },
  });

  const smear = useDerivedValue(() => {
    const all = tops.get();
    if (all.length === 0 || isBrowsing.get()) return 0;
    const start = all[Math.round(from.get())] ?? 0;
    const travel = (all[to.get()] ?? start) - start;
    // Nothing at either end of the move and strongest halfway, where it's fastest.
    const speed = 4 * progress.get() * (1 - progress.get());
    return Math.min(Math.max(travel * SMEAR, -MAX_SMEAR), MAX_SMEAR) * speed;
  });

  const columnStyle = useAnimatedStyle(() => {
    const all = tops.get();
    if (all.length === 0) return { opacity: 0 };
    const top = isBrowsing.get() ? scrolled.get() : getTop(all, focus.get());
    // The blur trails behind, so half of it is taken off to keep the line itself in place.
    return {
      opacity: 1,
      transform: [{ translateY: ACTIVE_TOP - top - smear.get() / 2 }],
    };
  });

  return (
    <Animated.View
      entering={FadeIn.delay(180).duration(320)}
      exiting={FadeOut.duration(160)}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel="Lyrics"
      accessibilityValue={{ text: lines[current]?.text ?? '' }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={({ nativeEvent }) => {
        const next = lines[active + (nativeEvent.actionName === 'increment' ? 1 : -1)];
        if (next) seek(next.start);
      }}
      style={style}>
      <GestureDetector gesture={pan}>
        <View collapsable={false} style={StyleSheet.absoluteFill}>
          <FadedEdges top={ACTIVE_TOP} bottom={BOTTOM_FADE}>
            <View style={[styles.anchor, { left: margin, right: margin }]}>
              <Animated.View style={columnStyle}>
                {lines.map(({ text }, index) => (
                  <LyricLine
                    // Not the start, which changes while the timing is adjusted.
                    key={index}
                    index={index}
                    text={text}
                    isNear={index >= current - LINES_BEFORE && index <= current + LINES_AFTER}
                    focus={focus}
                    browsing={browsing}
                    smear={smear}
                    onMeasure={onMeasure}
                  />
                ))}
              </Animated.View>
            </View>
          </FadedEdges>
        </View>
      </GestureDetector>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // Lets the column be as tall as it needs, whatever the window's height.
  anchor: {
    position: 'absolute',
    top: 0,
  },
});
