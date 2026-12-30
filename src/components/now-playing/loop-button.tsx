import { SymbolView } from 'expo-symbols';
import { StyleSheet, Text } from 'react-native';
import { Pressable } from 'react-native-gesture-handler';
import Animated, { FadeOut, ZoomIn } from 'react-native-reanimated';

import { usePlaybackPosition } from '@/context/playback-position';

const LABELS = {
  A: 'Set loop start',
  B: 'Set loop end',
  clear: 'Clear loop',
};

/** Tap to lock A, tap again to lock B, tap once more to clear the loop. */
export function LoopButton() {
  const { loop, advanceLoop } = usePlaybackPosition();
  const step = loop.start === null ? 'A' : loop.end === null ? 'B' : 'clear';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={LABELS[step]}
      onPress={advanceLoop}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
      <Animated.View
        key={step}
        entering={ZoomIn.duration(180)}
        exiting={FadeOut.duration(120)}
        style={styles.icon}>
        {step === 'clear' ? (
          <SymbolView
            name={{ ios: 'xmark', android: 'close', web: 'close' }}
            size={19}
            weight="semibold"
            tintColor="#fff"
          />
        ) : (
          <Text style={[styles.letter, step === 'B' && styles.active]}>{step}</Text>
        )}
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 48,
    height: 48,
  },
  pressed: {
    opacity: 0.5,
  },
  icon: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letter: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 21,
    fontWeight: '700',
  },
  active: {
    color: '#fff',
  },
});
