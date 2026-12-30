import { useSyncExternalStore } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { FadeIn, useAnimatedStyle, withTiming } from 'react-native-reanimated';

import { Glass } from '@/components/now-playing/glass';
import { IconButton } from '@/components/now-playing/icon-button';
import { MiniLyric } from '@/components/now-playing/mini-lyric';
import { ON_VIDEO_TINT } from '@/components/now-playing/skip-button';
import type { Track } from '@/data/tracks';
import { readVideoLyrics, setVideoLyrics, subscribeToVideoLyrics } from '@/data/video-lyrics';
import { useLyrics } from '@/hooks/use-lyrics';

const useIsOn = () =>
  useSyncExternalStore(subscribeToVideoLyrics, readVideoLyrics, readVideoLyrics);

type VideoLyricsProps = {
  track: Track;
  /** Space to leave below, such as for the controls. */
  bottom: number;
};

/** The line being sung, over a full-screen video. Only for synced lyrics. */
export function VideoLyrics({ track, bottom }: VideoLyricsProps) {
  const isOn = useIsOn();
  const lyrics = useLyrics(track);
  const placeStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: withTiming(-bottom, { duration: 220 }) }],
  }));

  if (!isOn || !lyrics?.lines) return null;
  return (
    <Animated.View
      entering={FadeIn.duration(180)}
      pointerEvents="none"
      style={[styles.strip, placeStyle]}>
      <MiniLyric
        key={`${track.id}-${lyrics.checkedAt}`}
        lines={lyrics.lines}
        align="bottom"
        isOnVideo
        style={styles.lines}
      />
    </Animated.View>
  );
}

/** Shows and hides the lyrics over the video. Not there for songs without synced ones. */
export function VideoLyricsToggle({ track, onPress }: { track: Track; onPress: () => void }) {
  const isOn = useIsOn();
  const lyrics = useLyrics(track);
  if (!lyrics?.lines) return null;

  return (
    <Glass
      isInteractive
      tintColor={ON_VIDEO_TINT}
      fallbackColor={ON_VIDEO_TINT}
      style={styles.toggle}>
      <IconButton
        icon={
          isOn
            ? { ios: 'quote.bubble.fill', android: 'lyrics', web: 'lyrics' }
            : { ios: 'quote.bubble', android: 'lyrics', web: 'lyrics' }
        }
        label="Lyrics"
        size={20}
        color={isOn ? '#fff' : 'rgba(255,255,255,0.55)'}
        selected={isOn}
        onPress={() => {
          setVideoLyrics(!isOn);
          onPress();
        }}
      />
    </Glass>
  );
}

const styles = StyleSheet.create({
  strip: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  lines: {
    width: '80%',
    maxWidth: 560,
    height: 56,
  },
  toggle: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
});
