import { Redirect, router, usePreventZoomTransitionDismissal } from 'expo-router';
import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CoverBackdrop } from '@/components/cover-backdrop';
import { CoverStage } from '@/components/now-playing/cover-stage';
import { Glass } from '@/components/now-playing/glass';
import { IconButton } from '@/components/now-playing/icon-button';
import { PlayModeSwitcher } from '@/components/now-playing/play-mode-switcher';
import { PlayerIsland } from '@/components/now-playing/player-island';
import { PlayerPanel } from '@/components/now-playing/player-panel';
import { SwipeDownToClose } from '@/components/now-playing/swipe-down-to-close';
import { SongMenu } from '@/components/songs/song-menu';
import { usePlayer } from '@/context/player';

const FOOTER_ICON = 'rgba(255,255,255,0.55)';

export default function PlayerScreen() {
  const insets = useSafeAreaInsets();
  const { track, isPlaying, togglePlay, toggleLike, next, previous } = usePlayer();

  // The system's swipe to close covers everything above the seek bar, so it can't steal its drags.
  // Below it, the buttons have their own swipe, and the footer's switchers use swipes themselves.
  // Lyrics scroll, so while they're open it stops above them.
  const [stage, setStage] = useState<{ top: number; bottom: number }>();
  const [scrollTop, setScrollTop] = useState<number | null>(null);
  const [titleBottom, setTitleBottom] = useState(0);
  const dismissalBottom =
    stage && (scrollTop === null ? stage.bottom + titleBottom : stage.top + scrollTop);
  usePreventZoomTransitionDismissal({ unstable_dismissalBoundsRect: { maxY: dismissalBottom } });

  if (!track) return <Redirect href="/" />;

  return (
    <View style={styles.screen}>
      <SwipeDownToClose
        enabled={Platform.OS !== 'ios' && scrollTop === null}
        style={styles.stage}>
        <CoverBackdrop cover={track.cover} shade={0.12} />

        <View style={[styles.header, { paddingTop: insets.top }]}>
          <Glass isInteractive style={styles.headerButton}>
            <IconButton
              icon={{ ios: 'chevron.down', android: 'keyboard_arrow_down', web: 'keyboard_arrow_down' }}
              label="Close player"
              onPress={() => router.back()}
              size={19}
              color="rgba(255,255,255,0.8)"
            />
          </Glass>
          <Text numberOfLines={1} style={styles.playlist}>
            {track.album ?? 'Library'}
          </Text>
          <Glass isInteractive style={styles.headerButton}>
            <SongMenu
              label="More options"
              color="rgba(255,255,255,0.8)"
              onEdit={() => router.push({ pathname: '/edit-metadata', params: { id: track.id } })}
            />
          </Glass>
        </View>

        <CoverStage
          track={track}
          onLayout={({ nativeEvent: { layout } }) =>
            setStage({ top: layout.y, bottom: layout.y + layout.height })
          }
          onScrollAreaChange={setScrollTop}
        />

        <PlayerPanel
          track={track}
          isPlaying={isPlaying}
          isLiked={track.isFavorite}
          onTogglePlay={togglePlay}
          onToggleLike={toggleLike}
          onPrevious={previous}
          onNext={next}
          onTitleLayout={setTitleBottom}
        />
      </SwipeDownToClose>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom + 16, 20) }]}>
        <PlayModeSwitcher />
        <PlayerIsland />
        <IconButton
          icon={{ ios: 'square.and.arrow.up', android: 'ios_share', web: 'ios_share' }}
          label="Share"
          color={FOOTER_ICON}
          weight="light"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#010A08',
  },
  stage: {
    flex: 1,
    overflow: 'hidden',
    borderBottomLeftRadius: 55,
    borderBottomRightRadius: 55,
    borderCurve: 'continuous',
  },
  // Oversized so the blur never shows soft edges.
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 25,
  },
  headerButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  playlist: {
    flexShrink: 1,
    color: '#fff',
    fontSize: 15.5,
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 12,
    paddingHorizontal: 23,
  },
});
