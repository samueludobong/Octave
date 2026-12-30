import { router, Stack } from 'expo-router';
import { useEffect, useEffectEvent, useState } from 'react';
import {
  AccessibilityInfo,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Glass } from '@/components/now-playing/glass';
import { IconButton } from '@/components/now-playing/icon-button';
import { PlayButton } from '@/components/now-playing/play-button';
import { SEEK_BAR_HEIGHT, SeekBar } from '@/components/now-playing/seek-bar';
import { ON_VIDEO_TINT, SkipButton } from '@/components/now-playing/skip-button';
import { fitVideo, SongVideo } from '@/components/now-playing/song-video';
import { SwipeDownToClose } from '@/components/now-playing/swipe-down-to-close';
import { VideoLyrics, VideoLyricsToggle } from '@/components/now-playing/video-lyrics';
import { usePlaybackPosition } from '@/context/playback-position';
import { usePlayer } from '@/context/player';

/** How long the controls stay after the last touch while the video plays. */
const CONTROLS_MS = 3000;
const CONTROLS_BOTTOM = 10;

const close = () => {
  if (router.canGoBack()) router.back();
};

/** The playing song's video, as large as the screen allows. Tapping shows and hides the controls. */
export default function VideoScreen() {
  return (
    // The app's own provider keeps the upright margins while this screen is sideways.
    <SafeAreaProvider>
      <FullScreenVideo />
    </SafeAreaProvider>
  );
}

function FullScreenVideo() {
  const { track, isPlaying, togglePlay } = usePlayer();
  const { isScrubbing } = usePlaybackPosition();
  const window = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const [areControlsVisible, setAreControlsVisible] = useState(true);
  // Goes up with every use of the controls, which keeps them on screen for longer.
  const [uses, setUses] = useState(0);
  const keepControls = () => setUses((count) => count + 1);

  const isWaitingToHide = areControlsVisible && isPlaying && !isScrubbing;
  useEffect(() => {
    if (!isWaitingToHide) return;
    const timer = setTimeout(async () => {
      // VoiceOver needs them to stay where they can be found.
      if (!(await AccessibilityInfo.isScreenReaderEnabled())) setAreControlsVisible(false);
    }, CONTROLS_MS);
    return () => clearTimeout(timer);
  }, [isWaitingToHide, uses]);

  // The next song may not have a video.
  const hasVideo = Boolean(track?.videoUri);
  const closeWithoutVideo = useEffectEvent(close);
  useEffect(() => {
    if (!hasVideo) closeWithoutVideo();
  }, [hasVideo]);

  if (!track?.video || !track.videoUri) return <View style={styles.screen} />;
  const isWide = track.video.width > track.video.height;

  return (
    <SwipeDownToClose style={styles.screen}>
      <Stack.Screen options={{ orientation: isWide ? 'landscape' : 'portrait_up' }} />
      <SongVideo
        key={track.id}
        uri={track.videoUri}
        onReady={() => {}}
        style={fitVideo(track.video, window)}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={areControlsVisible ? 'Hide controls' : 'Show controls'}
        onPress={() => setAreControlsVisible(!areControlsVisible)}
        style={StyleSheet.absoluteFill}
      />
      <VideoLyrics
        track={track}
        bottom={
          areControlsVisible
            ? insets.bottom + CONTROLS_BOTTOM + SEEK_BAR_HEIGHT + 6
            : insets.bottom + 16
        }
      />
      {areControlsVisible && (
        <Animated.View
          entering={FadeIn.duration(180)}
          exiting={FadeOut.duration(180)}
          pointerEvents="box-none"
          style={[
            styles.controls,
            {
              paddingTop: insets.top + 14,
              paddingBottom: insets.bottom + CONTROLS_BOTTOM,
              paddingLeft: insets.left + 20,
              paddingRight: insets.right + 20,
            },
          ]}>
          <View pointerEvents="none" style={styles.shade} />
          <View pointerEvents="box-none" style={styles.row}>
            <Glass
              isInteractive
              tintColor={ON_VIDEO_TINT}
              fallbackColor={ON_VIDEO_TINT}
              style={styles.close}>
              <IconButton
                icon={{
                  ios: 'arrow.down.right.and.arrow.up.left',
                  android: 'fullscreen_exit',
                  web: 'fullscreen_exit',
                }}
                label="Exit full screen"
                size={18}
                onPress={close}
              />
            </Glass>
            <View pointerEvents="none" style={styles.text}>
              <Text numberOfLines={1} style={styles.title}>
                {track.title}
              </Text>
              <Text numberOfLines={1} style={styles.artist}>
                {track.artist}
              </Text>
            </View>
            <VideoLyricsToggle track={track} onPress={keepControls} />
          </View>

          <View pointerEvents="box-none" style={styles.playback}>
            <SkipButton direction="back" isOnVideo onPress={keepControls} />
            <PlayButton
              isPlaying={isPlaying}
              iconSize={30}
              isOnVideo
              onPress={togglePlay}
              style={styles.play}
            />
            <SkipButton direction="forward" isOnVideo onPress={keepControls} />
          </View>

          <SeekBar duration={track.durationSeconds} />
        </Animated.View>
      )}
    </SwipeDownToClose>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#000',
  },
  controls: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'space-between',
  },
  shade: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  close: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  text: {
    flex: 1,
  },
  title: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '600',
  },
  artist: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 14,
  },
  playback: {
    // Centered on the screen, whatever the rows above and below take up.
    ...StyleSheet.absoluteFill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 36,
  },
  play: {
    width: 76,
    height: 76,
    borderRadius: 38,
  },
});
