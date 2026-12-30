import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions, View, type LayoutChangeEvent } from 'react-native';
import { GestureDetector, Pressable } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { Glass } from '@/components/now-playing/glass';
import { IconButton } from '@/components/now-playing/icon-button';
import { LyricsHint, MiniLyric } from '@/components/now-playing/mini-lyric';
import { PlainLyrics } from '@/components/now-playing/plain-lyrics';
import { SKIP_BUTTON_SIZE, SkipButton } from '@/components/now-playing/skip-button';
import { fitVideo } from '@/components/now-playing/song-video';
import { SyncedLyrics } from '@/components/now-playing/synced-lyrics';
import { useSongSwipe } from '@/components/now-playing/use-song-swipe';
import { VIDEO_FADE_MS, VideoStage } from '@/components/now-playing/video-stage';
import { VideoSwitch } from '@/components/now-playing/video-switch';
import { usePlayer } from '@/context/player';
import type { Track } from '@/data/tracks';
import { useLyrics } from '@/hooks/use-lyrics';
import { useIsPro } from '@/hooks/use-pro';
import { openPaywall } from '@/utils/open-paywall';

const SIDE_MARGIN = 25;
const SMALL_COVER = 68;
const SMALL_COVER_TOP = 10;
const LYRICS_TOP = SMALL_COVER_TOP + SMALL_COVER + 8;
const CAPTION_GAP = 14;
const CORNER_BOTTOM = 12;
/** Two lines of lyrics. */
const CAPTION_HEIGHT = 44;
/** Room for the switch above, and for a line of lyrics and the row of buttons below. */
const VIDEO_TOP = 60;
const VIDEO_GAP = 12;
const VIDEO_BOTTOM = CORNER_BOTTOM + SKIP_BUTTON_SIZE + CAPTION_HEIGHT + 2 * VIDEO_GAP;
/** Ends the lyrics above the row of buttons. */
const LYRICS_BOTTOM = CORNER_BOTTOM + SKIP_BUTTON_SIZE + 8;
/** Between the skip buttons when they're together under the lyrics or a video. */
const SKIP_GAP = 24;

/** Where a skip button goes, in between its places by the cover, under the lyrics and under the video. */
function blend(at: { cover: number; lyrics: number; video: number }, tucked: number, video: number) {
  'worklet';
  const withoutVideo = at.cover + (at.lyrics - at.cover) * tucked;
  return withoutVideo + (at.video - withoutVideo) * video;
}

type CoverStageProps = {
  track: Track;
  onLayout: (event: LayoutChangeEvent) => void;
  /** Reports where the lyrics start, which scroll by hand, from the top of the stage, or null while they're closed. */
  onScrollAreaChange: (top: number | null) => void;
};

/**
 * The cover and the lyrics. Tapping the cover switches between it in the center and the lyrics,
 * with the cover in the corner. Synced lyrics open by themselves, plain ones wait for a tap.
 * Songs that came from a video can show it instead, with a switch above.
 * Swiping sideways changes the song.
 */
export function CoverStage({ track, onLayout, onScrollAreaChange }: CoverStageProps) {
  const { width, height } = useWindowDimensions();
  const isPro = useIsPro();
  const { prefersVideo, setPrefersVideo } = usePlayer();
  const isVideo = track.videoUri !== null && prefersVideo;
  const lyrics = useLyrics(track);
  const synced = lyrics?.lines ?? null;
  const plain = lyrics?.plain ?? null;
  // Starts over with other lyrics.
  const lyricsKey = `${track.id}-${lyrics?.checkedAt}`;

  // Kept for the next songs too, unlike opening plain lyrics.
  const [prefersCover, setPrefersCover] = useState(false);
  const [openPlainId, setOpenPlainId] = useState<string | null>(null);
  const isTucked =
    !isVideo && (synced ? !prefersCover : plain !== null && openPlainId === track.id);

  const toggle = () => {
    if (synced) setPrefersCover(isTucked);
    else setOpenPlainId(isTucked ? null : track.id);
  };

  useEffect(() => {
    onScrollAreaChange(isTucked ? LYRICS_TOP : null);
  }, [isTucked, onScrollAreaChange]);

  const coverSize = Math.min(width * 0.68, height * 0.32);

  const [stage, setStage] = useState({ width, height: 0 });
  // 0 with the cover in the center, 1 with it in the corner.
  const tucked = useSharedValue(isTucked ? 1 : 0);
  useEffect(() => {
    tucked.set(withSpring(isTucked ? 1 : 0, { duration: 550, dampingRatio: 0.9 }));
  }, [isTucked, tucked]);

  // The cover stays until the video has its first frame, so there's never a gap between them.
  const [readyVideo, setReadyVideo] = useState<string | null>(null);
  const isVideoShowing = isVideo && readyVideo === track.id;
  const coverOpacity = useSharedValue(1);
  useEffect(() => {
    coverOpacity.set(withTiming(isVideoShowing ? 0 : 1, { duration: VIDEO_FADE_MS }));
  }, [isVideoShowing, coverOpacity]);

  const coverStyle = useAnimatedStyle(() => {
    const amount = tucked.get();
    const x = SIDE_MARGIN + SMALL_COVER / 2 - stage.width / 2;
    const y = SMALL_COVER_TOP + SMALL_COVER / 2 - stage.height / 2;
    return {
      opacity: coverOpacity.get(),
      transform: [
        { translateX: x * amount },
        { translateY: y * amount },
        { scale: 1 + (SMALL_COVER / coverSize - 1) * amount },
      ],
    };
  });

  // 0 with the skip buttons by the cover, 1 with them under the video.
  const underVideo = useSharedValue(isVideo ? 1 : 0);
  useEffect(() => {
    underVideo.set(withSpring(isVideo ? 1 : 0, { duration: 450, dampingRatio: 0.9 }));
  }, [isVideo, underVideo]);

  const videoArea = {
    width: stage.width - 2 * SIDE_MARGIN,
    height: stage.height - VIDEO_TOP - VIDEO_BOTTOM,
  };
  const videoHeight = track.video ? fitVideo(track.video, videoArea).height : 0;
  // The video sits in the middle of its area, with the lyrics right below it and then the buttons,
  // which stay where they are when there are no lyrics.
  const videoCaptionTop = VIDEO_TOP + (videoArea.height + videoHeight) / 2 + VIDEO_GAP;
  const videoButtonsTop = videoCaptionTop + CAPTION_HEIGHT + VIDEO_GAP;

  // On either side of the cover in the center, or together in a row under the lyrics or the video.
  const sideMargin = Math.max(((stage.width - coverSize) / 2 - SKIP_BUTTON_SIZE) / 2, 0);
  const backInRow = (stage.width - SKIP_GAP) / 2 - SKIP_BUTTON_SIZE;
  const forwardInRow = (stage.width + SKIP_GAP) / 2;
  const back = { cover: sideMargin, lyrics: backInRow, video: backInRow };
  const forward = {
    cover: stage.width - sideMargin - SKIP_BUTTON_SIZE,
    lyrics: forwardInRow,
    video: forwardInRow,
  };
  const top = {
    cover: (stage.height - SKIP_BUTTON_SIZE) / 2,
    lyrics: stage.height - CORNER_BOTTOM - SKIP_BUTTON_SIZE,
    video: videoButtonsTop,
  };
  const backStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: blend(back, tucked.get(), underVideo.get()) },
      { translateY: blend(top, tucked.get(), underVideo.get()) },
    ],
  }));
  const forwardStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: blend(forward, tucked.get(), underVideo.get()) },
      { translateY: blend(top, tucked.get(), underVideo.get()) },
    ],
  }));

  const { pan, swipeStyle, isArriving } = useSongSwipe();

  const captionStyle = [styles.caption, { top: stage.height / 2 + coverSize / 2 + CAPTION_GAP }];

  return (
    <GestureDetector gesture={pan}>
      <View
        collapsable={false}
        onLayout={(event) => {
          setStage(event.nativeEvent.layout);
          onLayout(event);
        }}
        style={styles.stage}>
        <Animated.View style={[styles.song, swipeStyle]}>
          {/* Hidden for the one frame before its place is known. */}
          <Animated.View style={[coverStyle, stage.height === 0 && styles.hidden]}>
            <Pressable
              disabled={!lyrics || isVideo}
              accessibilityRole={lyrics ? 'button' : 'image'}
              accessibilityLabel={`Cover art for ${track.title}`}
              accessibilityHint={
                lyrics ? (isTucked ? 'Shows the cover' : 'Shows the lyrics') : undefined
              }
              onPress={toggle}>
              <Image
                source={track.cover}
                // A cover that slides in must already be the new one.
                transition={isArriving ? 0 : 400}
                style={[styles.cover, { width: coverSize, height: coverSize }]}
              />
            </Pressable>
          </Animated.View>
          {synced && isTucked && (
            <SyncedLyrics
              key={lyricsKey}
              lines={synced}
              margin={SIDE_MARGIN}
              style={styles.lyrics}
            />
          )}
          {synced && !isTucked && !isVideo && stage.height > 0 && (
            <MiniLyric key={lyricsKey} lines={synced} style={captionStyle} />
          )}
          {synced && isVideoShowing && (
            <MiniLyric
              key={`${lyricsKey}-video`}
              lines={synced}
              style={[styles.caption, styles.videoCaption, { top: videoCaptionTop }]}
            />
          )}
          {plain && isTucked && (
            <PlainLyrics key={track.id} text={plain} margin={SIDE_MARGIN} style={styles.lyrics} />
          )}
          {plain && !isTucked && !isVideo && stage.height > 0 && <LyricsHint style={captionStyle} />}
          {isVideo && track.video && track.videoUri && stage.height > 0 && (
            <VideoStage
              key={track.id}
              uri={track.videoUri}
              size={track.video}
              area={videoArea}
              isVisible={isVideoShowing}
              onReady={() => setReadyVideo(track.id)}
              onClose={() => setReadyVideo(null)}
              style={styles.video}
            />
          )}
        </Animated.View>
        {stage.height > 0 && (
          <>
            <Animated.View style={[styles.skip, backStyle]}>
              <SkipButton direction="back" />
            </Animated.View>
            <Animated.View style={[styles.skip, forwardStyle]}>
              <SkipButton direction="forward" />
            </Animated.View>
          </>
        )}
        {track.videoUri && (
          <VideoSwitch isVideo={isVideo} onChange={setPrefersVideo} style={styles.switch} />
        )}
        {isVideo ? (
          <Glass isInteractive style={[styles.corner, { top: videoButtonsTop }]}>
            <IconButton
              icon={{
                ios: 'arrow.up.left.and.arrow.down.right',
                android: 'fullscreen',
                web: 'fullscreen',
              }}
              label="Full screen"
              size={18}
              color="rgba(255,255,255,0.8)"
              onPress={() => router.push('/video')}
            />
          </Glass>
        ) : (
          <Glass isInteractive style={styles.corner}>
            <IconButton
              icon={{ ios: 'text.magnifyingglass', android: 'manage_search', web: 'manage_search' }}
              label={isPro ? 'Search for lyrics' : 'Lyrics, with Octave Pro'}
              size={19}
              color="rgba(255,255,255,0.8)"
              onPress={() =>
                isPro
                  ? router.push({ pathname: '/lyrics-search', params: { id: track.id } })
                  : openPaywall()
              }
            />
          </Glass>
        )}
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  stage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  song: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skip: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  hidden: {
    opacity: 0,
  },
  cover: {
    borderRadius: 44,
    borderCurve: 'continuous',
  },
  lyrics: {
    position: 'absolute',
    top: LYRICS_TOP,
    bottom: LYRICS_BOTTOM,
    left: 0,
    right: 0,
  },
  video: {
    position: 'absolute',
    top: VIDEO_TOP,
    bottom: VIDEO_BOTTOM,
    left: SIDE_MARGIN,
    right: SIDE_MARGIN,
  },
  switch: {
    position: 'absolute',
    top: 14,
  },
  // Narrow enough to stay clear of the corner button.
  caption: {
    position: 'absolute',
    left: SIDE_MARGIN + 60,
    right: SIDE_MARGIN + 60,
    height: CAPTION_HEIGHT,
  },
  videoCaption: {
    left: SIDE_MARGIN,
    right: SIDE_MARGIN,
  },
  corner: {
    position: 'absolute',
    right: SIDE_MARGIN,
    bottom: CORNER_BOTTOM,
    width: 48,
    height: 48,
    borderRadius: 24,
  },
});
