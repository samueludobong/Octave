import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { Glass } from '@/components/now-playing/glass';
import { ON_VIDEO_TINT } from '@/components/now-playing/skip-button';

type PlayButtonProps = {
  isPlaying: boolean;
  iconSize: number;
  isOnVideo?: boolean;
  onPress: () => void;
  /** Sets the size and shape. */
  style: StyleProp<ViewStyle>;
};

export function PlayButton({
  isPlaying,
  iconSize,
  isOnVideo = false,
  onPress,
  style,
}: PlayButtonProps) {
  return (
    <Glass
      isInteractive
      tintColor={isOnVideo ? ON_VIDEO_TINT : undefined}
      fallbackColor={isOnVideo ? ON_VIDEO_TINT : undefined}
      style={style}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={isPlaying ? 'Pause' : 'Play'}
        onPress={onPress}
        style={styles.button}>
        <SymbolView
          name={
            isPlaying
              ? { ios: 'pause.fill', android: 'pause', web: 'pause' }
              : { ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' }
          }
          size={iconSize}
          tintColor="#fff"
        />
      </Pressable>
    </Glass>
  );
}

const styles = StyleSheet.create({
  button: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
