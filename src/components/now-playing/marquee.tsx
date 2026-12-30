import { MaskedView } from '@expo/ui/community/masked-view';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

const GAP = 48;
const POINTS_PER_SECOND = 28;
const START_DELAY_MS = 1800;

type MarqueeProps = {
  text: string;
  height: number;
  /** Width of the soft fade at each edge. */
  fade?: number;
  textStyle?: StyleProp<TextStyle>;
  style?: StyleProp<ViewStyle>;
};

/** Single line of text that scrolls with faded edges, but only when it doesn't fit. */
export function Marquee({ text, height, fade = 16, textStyle, style }: MarqueeProps) {
  const [containerWidth, setContainerWidth] = useState(0);
  const [textWidth, setTextWidth] = useState(0);
  const offset = useSharedValue(0);

  const available = containerWidth - fade;
  const overflows = containerWidth > 0 && textWidth > available;
  const distance = textWidth + GAP;

  useEffect(() => {
    offset.set(0);
    if (overflows) {
      offset.set(
        withDelay(
          START_DELAY_MS,
          withRepeat(
            withTiming(-distance, {
              duration: (distance / POINTS_PER_SECOND) * 1000,
              easing: Easing.linear,
            }),
            -1
          )
        )
      );
    }
    return () => cancelAnimation(offset);
  }, [distance, offset, overflows]);

  const trackStyle = useAnimatedStyle(() => ({ transform: [{ translateX: offset.get() }] }));

  return (
    <View
      accessible
      accessibilityLabel={text}
      onLayout={(event) => setContainerWidth(event.nativeEvent.layout.width)}
      style={[{ height }, style]}>
      {containerWidth > 0 && (
        <MaskedView
          style={{ width: containerWidth, height }}
          maskElement={
            <View
              style={{
                width: containerWidth,
                height,
                experimental_backgroundImage: `linear-gradient(to right, transparent, black ${fade}px, black ${containerWidth - fade}px, transparent)`,
              }}
            />
          }>
          <Animated.View style={[styles.track, { height, paddingLeft: fade }, trackStyle]}>
            <Text
              numberOfLines={1}
              onLayout={(event) => setTextWidth(event.nativeEvent.layout.width)}
              style={textStyle}>
              {text}
            </Text>
            {overflows && (
              <Text numberOfLines={1} style={[textStyle, { marginLeft: GAP }]}>
                {text}
              </Text>
            )}
          </Animated.View>
        </MaskedView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // Wide enough that the text is laid out at its natural width.
  track: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: 4000,
    flexDirection: 'row',
    alignItems: 'center',
  },
});
