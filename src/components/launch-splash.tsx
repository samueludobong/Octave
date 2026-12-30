import { Image } from 'expo-image';
import * as SplashScreen from 'expo-splash-screen';
import { useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

/** Matches `imageWidth` in app.json, so the still launch image turns into this one unnoticed. */
const LOGO_SIZE = 128;
const WORDMARK_WIDTH = 190;
const WORDMARK_HEIGHT = (WORDMARK_WIDTH * 132) / 750;
const IMAGE_COUNT = 4;

/** Center of the record's hole and sizes, as fractions of the logo artwork. */
const HOLE_X = 0.45;
const HOLE_Y = 0.52;
const HOLE_SIZE = LOGO_SIZE * 0.051;
const LABEL_SIZE = LOGO_SIZE * 0.245;

const ZOOM_DELAY = 1500;
const ZOOM_DURATION = 950;
const DISSOLVE_DELAY = ZOOM_DELAY + 900;
const DISSOLVE_DURATION = 450;

/**
 * Picks up from the system launch image: the record spins while OCTAVE writes in, then the view
 * flies into the record's hole and dissolves into the home screen.
 */
export function LaunchSplash() {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const isMotionReduced = useReducedMotion();
  // A ref, not state: several images can settle before the next render.
  const settledImages = useRef(0);
  const [isDone, setIsDone] = useState(false);

  const rotation = useSharedValue(0);
  const written = useSharedValue(0);
  const zoom = useSharedValue(0);
  const opacity = useSharedValue(1);

  // Enough for the hole to cover the screen from corner to corner.
  const maxScale = (Math.hypot(width, height) / HOLE_SIZE) * 1.05;

  const start = () => {
    SplashScreen.hide();
    // Gets up to speed, then keeps turning until the splash is gone.
    rotation.set(
      withSequence(
        withTiming(90, { duration: 600, easing: Easing.in(Easing.quad) }),
        withTiming(810, { duration: 2400, easing: Easing.linear })
      )
    );
    written.set(withDelay(300, withTiming(1, { duration: 700, easing: Easing.inOut(Easing.quad) })));
    if (!isMotionReduced) {
      zoom.set(
        withDelay(
          ZOOM_DELAY,
          withTiming(1, { duration: ZOOM_DURATION, easing: Easing.in(Easing.quad) })
        )
      );
    }
    opacity.set(
      withDelay(
        DISSOLVE_DELAY,
        withTiming(0, { duration: DISSOLVE_DURATION, reduceMotion: ReduceMotion.Never }, () => {
          scheduleOnRN(setIsDone, true);
        }),
        ReduceMotion.Never
      )
    );
  };

  // Failed images count too, so a bad asset can't leave the app stuck on the launch image.
  const onImageSettled = () => {
    settledImages.current += 1;
    if (settledImages.current === IMAGE_COUNT) start();
  };

  const screenStyle = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  const recordStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${rotation.get()}deg` }] }));
  const wordmarkStyle = useAnimatedStyle(() => ({
    width: written.get() * WORDMARK_WIDTH,
    opacity: interpolate(zoom.get(), [0, 0.25], [1, 0], Extrapolation.CLAMP),
  }));
  // Exponential, so it feels like steady travel. The hole drifts to the middle of the screen.
  const logoStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: (0.5 - HOLE_X) * LOGO_SIZE * zoom.get() },
      { translateY: (0.5 - HOLE_Y) * LOGO_SIZE * zoom.get() },
      { scale: Math.pow(maxScale, zoom.get()) },
    ],
  }));

  if (isDone) return null;

  return (
    <Animated.View style={[styles.screen, screenStyle]}>
      <Animated.View style={[styles.logo, logoStyle]}>
        <Image
          source={require('@/assets/images/brand/turntable-box.png')}
          onLoad={onImageSettled}
          onError={onImageSettled}
          style={StyleSheet.absoluteFill}
        />
        <Animated.View style={[styles.record, recordStyle]}>
          <Image
            source={require('@/assets/images/brand/turntable-record.png')}
            onLoad={onImageSettled}
            onError={onImageSettled}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
        <Image
          source={require('@/assets/images/brand/turntable-arm.png')}
          onLoad={onImageSettled}
          onError={onImageSettled}
          style={StyleSheet.absoluteFill}
        />
        {/* Drawn over the artwork so the hole's edge stays sharp however far it's zoomed. */}
        <View style={[styles.disc, styles.label]} />
        <View style={[styles.disc, styles.hole]} />
      </Animated.View>

      <View style={[styles.wordmarkArea, { bottom: insets.bottom + 40 }]}>
        <Animated.View style={[styles.wordmarkReveal, wordmarkStyle]}>
          <Image
            accessibilityLabel="Octave"
            source={require('@/assets/images/brand/wordmark.png')}
            onLoad={onImageSettled}
            onError={onImageSettled}
            style={styles.wordmark}
          />
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  screen: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: LOGO_SIZE,
    height: LOGO_SIZE,
    transformOrigin: [HOLE_X * LOGO_SIZE, HOLE_Y * LOGO_SIZE, 0],
  },
  // Where the record sits in the 100-unit logo artwork.
  record: {
    position: 'absolute',
    left: '11%',
    top: '18%',
    width: '68%',
    height: '68%',
  },
  disc: {
    position: 'absolute',
    left: HOLE_X * LOGO_SIZE,
    top: HOLE_Y * LOGO_SIZE,
    transform: [{ translateX: '-50%' }, { translateY: '-50%' }],
  },
  label: {
    width: LABEL_SIZE,
    height: LABEL_SIZE,
    borderRadius: LABEL_SIZE / 2,
    backgroundColor: '#FFF1DC',
  },
  hole: {
    width: HOLE_SIZE,
    height: HOLE_SIZE,
    borderRadius: HOLE_SIZE / 2,
    backgroundColor: '#14080B',
  },
  wordmarkArea: {
    position: 'absolute',
    width: WORDMARK_WIDTH,
    height: WORDMARK_HEIGHT,
  },
  wordmarkReveal: {
    height: WORDMARK_HEIGHT,
    overflow: 'hidden',
  },
  wordmark: {
    width: WORDMARK_WIDTH,
    height: WORDMARK_HEIGHT,
  },
});
