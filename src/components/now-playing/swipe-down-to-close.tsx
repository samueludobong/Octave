import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';

/** Downward drag, in points, that closes the player. */
const CLOSE_DISTANCE = 24;
/** Sideways or upward drift that means it isn't a swipe down. */
const DRIFT_LIMIT = 20;

type SwipeDownToCloseProps = {
  enabled?: boolean;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};

/** Closes the player on a swipe down, where the system's own zoom gesture isn't available. */
export function SwipeDownToClose({ enabled = true, style, children }: SwipeDownToCloseProps) {
  const pan = usePanGesture({
    enabled,
    runOnJS: true,
    activeOffsetY: CLOSE_DISTANCE,
    failOffsetY: -DRIFT_LIMIT,
    failOffsetX: [-DRIFT_LIMIT, DRIFT_LIMIT],
    onActivate: () => {
      if (router.canGoBack()) router.back();
    },
  });

  return (
    <GestureDetector gesture={pan}>
      <View collapsable={false} style={style}>
        {children}
      </View>
    </GestureDetector>
  );
}
