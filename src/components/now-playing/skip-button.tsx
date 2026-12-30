import type { SymbolViewProps } from 'expo-symbols';
import { StyleSheet } from 'react-native';

import { audioEngine } from '@/audio/engine';
import { Glass } from '@/components/now-playing/glass';
import { IconButton } from '@/components/now-playing/icon-button';
import { usePlaybackPosition } from '@/context/playback-position';
import type { SeekDistance } from '@/data/seek-distance';
import { useSeekDistance } from '@/hooks/use-seek-distance';

export const SKIP_BUTTON_SIZE = 48;

type Direction = 'back' | 'forward';

const ICONS: Record<Direction, Record<SeekDistance, SymbolViewProps['name']>> = {
  back: {
    5: { ios: 'gobackward.5', android: 'replay_5', web: 'replay_5' },
    10: { ios: 'gobackward.10', android: 'replay_10', web: 'replay_10' },
    // Android has no icon with a 15.
    15: { ios: 'gobackward.15', android: 'replay', web: 'replay' },
    30: { ios: 'gobackward.30', android: 'replay_30', web: 'replay_30' },
  },
  forward: {
    5: { ios: 'goforward.5', android: 'forward_5', web: 'forward_5' },
    10: { ios: 'goforward.10', android: 'forward_10', web: 'forward_10' },
    15: { ios: 'goforward.15', android: 'forward_media', web: 'forward_media' },
    30: { ios: 'goforward.30', android: 'forward_30', web: 'forward_30' },
  },
};

/** Darkens glass that sits on a video, so white icons still show when the picture is white. */
export const ON_VIDEO_TINT = 'rgba(0,0,0,0.45)';

type SkipButtonProps = {
  direction: Direction;
  isOnVideo?: boolean;
  onPress?: () => void;
};

/** Jumps within the song by the distance chosen in Settings. */
export function SkipButton({ direction, isOnVideo = false, onPress }: SkipButtonProps) {
  const { seek } = usePlaybackPosition();
  const distance = useSeekDistance();

  return (
    <Glass
      isInteractive
      tintColor={isOnVideo ? ON_VIDEO_TINT : undefined}
      fallbackColor={isOnVideo ? ON_VIDEO_TINT : undefined}
      style={styles.button}>
      <IconButton
        icon={ICONS[direction][distance]}
        label={`Skip ${direction} ${distance} seconds`}
        size={22}
        onPress={() => {
          // The engine knows the position more exactly than the last one shown.
          seek(audioEngine.position + (direction === 'forward' ? distance : -distance));
          onPress?.();
        }}
      />
    </Glass>
  );
}

const styles = StyleSheet.create({
  button: {
    width: SKIP_BUTTON_SIZE,
    height: SKIP_BUTTON_SIZE,
    borderRadius: SKIP_BUTTON_SIZE / 2,
  },
});
