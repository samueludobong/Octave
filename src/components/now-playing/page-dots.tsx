import { StyleSheet, View } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  type SharedValue,
} from 'react-native-reanimated';

type DotProps = { index: number; page: SharedValue<number> };

function Dot({ index, page }: DotProps) {
  const animatedStyle = useAnimatedStyle(() => ({
    opacity: interpolate(Math.abs(page.get() - index), [0, 1], [0.7, 0.25], Extrapolation.CLAMP),
  }));
  return <Animated.View style={[styles.dot, animatedStyle]} />;
}

/** Vertical position dots that follow the scroll; `page` is fractional mid-swipe. */
export function PageDots({ count, page }: { count: number; page: SharedValue<number> }) {
  return (
    <View pointerEvents="none" style={styles.dots}>
      {Array.from({ length: count }, (_, index) => (
        <Dot key={index} index={index} page={page} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  dots: {
    gap: 4,
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#fff',
  },
});
