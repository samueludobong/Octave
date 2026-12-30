import { useEffect, useEffectEvent } from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { fitVideo, SongVideo } from '@/components/now-playing/song-video';

export const VIDEO_FADE_MS = 280;

type Size = { width: number; height: number };

type VideoStageProps = {
  uri: string;
  size: Size;
  /** The room there is. The video fills as much of it as its shape allows. */
  area: Size;
  isVisible: boolean;
  onReady: () => void;
  onClose: () => void;
  style?: StyleProp<ViewStyle>;
};

/** The song's video in place of its cover, fading in and out. */
export function VideoStage({ uri, size, area, isVisible, onReady, onClose, style }: VideoStageProps) {
  const close = useEffectEvent(onClose);
  useEffect(() => () => close(), []);

  const opacity = useSharedValue(0);
  useEffect(() => {
    opacity.set(withTiming(isVisible ? 1 : 0, { duration: VIDEO_FADE_MS }));
  }, [isVisible, opacity]);
  const fadeStyle = useAnimatedStyle(() => ({ opacity: opacity.get() }));

  return (
    <Animated.View
      pointerEvents="none"
      exiting={FadeOut.duration(VIDEO_FADE_MS)}
      style={[styles.container, style]}>
      <Animated.View style={fadeStyle}>
        <SongVideo uri={uri} onReady={onReady} style={[styles.picture, fitVideo(size, area)]} />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  picture: {
    borderRadius: 24,
    borderCurve: 'continuous',
    overflow: 'hidden',
  },
});
