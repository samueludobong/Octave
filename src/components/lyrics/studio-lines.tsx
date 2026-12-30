import { memo, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { FadedEdges } from '@/components/now-playing/faded-edges';
import { Brand } from '@/constants/brand';
import { formatTime } from '@/utils/format-time';

/** Where the line being sung sits, as a share of the height. Leaves more room for what's coming. */
const CURRENT_PLACE = 0.34;
const FADE = 56;
const MOVE = { duration: 240, easing: Easing.out(Easing.cubic) };
const LINE_HEIGHT = 32;
const LINE_PADDING = 7;

type LineProps = {
  index: number;
  text: string;
  /** When it starts, once that's been set. */
  start?: number;
  /** The last one that was timed, so the one being sung. */
  isCurrent: boolean;
  onMeasure: (index: number, top: number) => void;
};

const Line = memo(function Line({ index, text, start, isCurrent, onMeasure }: LineProps) {
  const isTimed = start !== undefined;
  const animatedStyle = useAnimatedStyle(() => ({
    opacity: withTiming(isCurrent ? 1 : isTimed ? 0.32 : 0.5, MOVE),
  }));

  return (
    <Animated.View
      accessible
      accessibilityLabel={isTimed ? `${text}, ${formatTime(start)}` : text}
      accessibilityState={{ selected: isCurrent }}
      onLayout={({ nativeEvent }) => onMeasure(index, nativeEvent.layout.y)}
      style={[styles.line, animatedStyle]}>
      <Text style={styles.text}>{text}</Text>
      <Text style={styles.time}>{isTimed ? formatTime(start) : ''}</Text>
    </Animated.View>
  );
});

type StudioLinesProps = {
  words: string[];
  /** Start of every line that's been timed so far, in seconds. */
  marks: number[];
};

/** The song's lines, keeping the one being sung next to the red pointer. */
export function StudioLines({ words, marks }: StudioLinesProps) {
  const [height, setHeight] = useState(0);
  const current = marks.length - 1;
  // Before anything is sung, the first line waits in its place without the pointer.
  const shown = Math.max(current, 0);

  const tops = useRef<number[]>([]);
  const target = useRef(shown);
  const scrolled = useSharedValue(0);
  useEffect(() => {
    target.current = shown;
    const top = tops.current[shown];
    if (top !== undefined) scrolled.set(withTiming(top, MOVE));
  }, [scrolled, shown]);
  const [onMeasure] = useState(() => (index: number, top: number) => {
    tops.current[index] = top;
    // Opens right at the line it goes on from.
    if (index === target.current) scrolled.set(top);
  });

  const columnStyle = useAnimatedStyle(() => ({ transform: [{ translateY: -scrolled.get() }] }));
  const top = height * CURRENT_PLACE;

  return (
    <View onLayout={({ nativeEvent }) => setHeight(nativeEvent.layout.height)} style={styles.lines}>
      {height > 0 && (
        <>
          <FadedEdges top={FADE} bottom={FADE}>
            <Animated.View style={[styles.column, { top }, columnStyle]}>
              {words.map((text, index) => (
                <Line
                  key={index}
                  index={index}
                  text={text}
                  start={marks[index]}
                  isCurrent={index === current}
                  onMeasure={onMeasure}
                />
              ))}
            </Animated.View>
          </FadedEdges>
          {current >= 0 && (
            <Animated.View
              entering={FadeIn.duration(MOVE.duration)}
              exiting={FadeOut.duration(MOVE.duration)}
              pointerEvents="none"
              style={[styles.pointer, { top: top + LINE_PADDING }]}
            />
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  lines: {
    flex: 1,
  },
  column: {
    position: 'absolute',
    left: 38,
    right: 20,
  },
  line: {
    flexDirection: 'row',
    gap: 12,
    paddingVertical: LINE_PADDING,
  },
  text: {
    flex: 1,
    color: Brand.text,
    fontSize: 25,
    lineHeight: LINE_HEIGHT,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  time: {
    minWidth: 38,
    color: Brand.text,
    fontSize: 14,
    lineHeight: LINE_HEIGHT,
    fontVariant: ['tabular-nums'],
    textAlign: 'right',
  },
  pointer: {
    position: 'absolute',
    left: 20,
    width: 4,
    height: LINE_HEIGHT,
    borderRadius: 2,
    backgroundColor: Brand.red,
    boxShadow: Brand.redGlow,
  },
});
