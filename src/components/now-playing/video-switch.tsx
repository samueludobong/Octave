import { useEffect } from 'react';
import { StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';
import { Pressable } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { Glass } from '@/components/now-playing/glass';

const OPTION_WIDTH = 72;
const HEIGHT = 34;
const PADDING = 3;

const OPTIONS = [
  { label: 'Song', isVideo: false },
  { label: 'Video', isVideo: true },
];

type VideoSwitchProps = {
  isVideo: boolean;
  onChange: (isVideo: boolean) => void;
  style?: StyleProp<ViewStyle>;
};

/** Swaps between a song's cover and the video it came from. */
export function VideoSwitch({ isVideo, onChange, style }: VideoSwitchProps) {
  const thumb = useSharedValue(isVideo ? 1 : 0);
  useEffect(() => {
    thumb.set(withSpring(isVideo ? 1 : 0, { duration: 350, dampingRatio: 0.85 }));
  }, [isVideo, thumb]);
  const thumbStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: thumb.get() * OPTION_WIDTH }],
  }));

  return (
    <Glass accessibilityRole="tablist" style={[styles.track, style]}>
      <Animated.View style={[styles.thumb, thumbStyle]} />
      {OPTIONS.map((option) => {
        const isSelected = option.isVideo === isVideo;
        return (
          <Pressable
            key={option.label}
            accessibilityRole="tab"
            accessibilityLabel={option.label}
            accessibilityState={{ selected: isSelected }}
            hitSlop={{ top: 8, bottom: 8 }}
            onPress={() => onChange(option.isVideo)}
            style={styles.option}>
            <Text style={[styles.label, isSelected && styles.selected]}>{option.label}</Text>
          </Pressable>
        );
      })}
    </Glass>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    height: HEIGHT,
    padding: PADDING,
    borderRadius: HEIGHT / 2,
  },
  thumb: {
    position: 'absolute',
    top: PADDING,
    left: PADDING,
    width: OPTION_WIDTH,
    height: HEIGHT - 2 * PADDING,
    borderRadius: HEIGHT / 2 - PADDING,
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  option: {
    width: OPTION_WIDTH,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 13.5,
    fontWeight: '600',
  },
  selected: {
    color: '#fff',
  },
});
