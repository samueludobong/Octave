import { Image } from 'expo-image';
import { useIsFocused } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { PlayBadge } from '@/components/home/play-badge';
import { fitVideo, SongVideo } from '@/components/now-playing/song-video';
import { SongGlow } from '@/components/songs/song-glow';
import { Brand } from '@/constants/brand';
import type { Track } from '@/data/tracks';

const PHOTO = { width: 320, height: 306 };

/** Plays over the cover, which shows until the first frame is ready. */
function FeaturedVideo({ uri, size }: { uri: string; size: { width: number; height: number } }) {
  const [isReady, setIsReady] = useState(false);
  return (
    <View pointerEvents="none" style={[styles.photo, styles.video, !isReady && styles.hidden]}>
      <SongVideo
        uri={uri}
        onReady={() => setIsReady(true)}
        style={fitVideo(size, PHOTO, 'cover')}
      />
    </View>
  );
}

type FeaturedTrackProps = { track: Track; isPlaying: boolean; onPress: () => void };

/** The song that's playing, or the last one played when nothing is. */
export function FeaturedTrack({ track, isPlaying, onPress }: FeaturedTrackProps) {
  // Only while it can be seen: the player shows the video itself.
  const isFocused = useIsFocused();

  return (
    <View style={styles.hero}>
      <Image
        source={track.cover}
        contentFit="cover"
        transition={400}
        style={styles.photo}
      />
      {isFocused && track.video && track.videoUri && (
        <FeaturedVideo key={track.id} uri={track.videoUri} size={track.video} />
      )}
      <View style={styles.photoFade} />
      {/* Over the photo, so the glow hides the photo's edges. */}
      <SongGlow track={track} />

      <Text style={styles.eyebrow}>{isPlaying ? 'Now playing' : 'Last played'}</Text>
      <Text
        accessibilityRole="header"
        numberOfLines={3}
        style={[styles.title, track.title.length > 24 && styles.longTitle]}>
        {track.title}
      </Text>
      <View style={styles.artistRow}>
        {track.isFavorite && (
          <SymbolView
            name={{ ios: 'star.fill', android: 'star', web: 'star' }}
            size={15}
            tintColor={Brand.red}
          />
        )}
        <Text style={styles.artist}>{track.artist}</Text>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${isPlaying ? 'Pause' : 'Play'} ${track.title}`}
        onPress={onPress}
        style={({ pressed }) => [styles.play, pressed && styles.pressed]}>
        <PlayBadge isPlaying={isPlaying} size={56} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    minHeight: 300,
    justifyContent: 'flex-end',
    paddingHorizontal: 20,
  },
  photo: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    ...PHOTO,
  },
  video: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  hidden: {
    opacity: 0,
  },
  // Melts the photo into the page on its left, top and bottom edges.
  photoFade: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 322,
    height: 308,
    experimental_backgroundImage:
      'linear-gradient(to right, black, rgba(0,0,0,0.55) 45%, transparent 85%), linear-gradient(to top, black, transparent 45%), linear-gradient(to bottom, black, transparent 35%)',
  },
  eyebrow: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 15,
  },
  title: {
    maxWidth: 230,
    marginTop: 4,
    color: Brand.text,
    fontSize: 40,
    lineHeight: 43,
    fontWeight: '800',
    letterSpacing: -0.8,
  },
  longTitle: {
    fontSize: 30,
    lineHeight: 34,
    letterSpacing: -0.5,
  },
  artistRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 10,
  },
  artist: {
    flexShrink: 1,
    color: Brand.text,
    fontSize: 15,
    fontWeight: '500',
  },
  play: {
    alignSelf: 'flex-start',
    marginTop: 18,
    borderRadius: 28,
  },
  pressed: {
    opacity: 0.7,
  },
});
