import { useEffect, useEffectEvent, useRef } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

import { audioEngine } from '@/audio/engine';
import { useSound } from '@/context/sound';

import { VideoPicture, type VideoPictureRef } from '../../../modules/octave-video';

const FOLLOW_INTERVAL_MS = 100;

type Size = { width: number; height: number };

/** The size that shows all of a video in an area, or that covers all of the area. */
export function fitVideo(video: Size, area: Size, fit: 'contain' | 'cover' = 'contain'): Size {
  const pick = fit === 'contain' ? Math.min : Math.max;
  const scale = pick(area.width / video.width, area.height / video.height);
  return { width: video.width * scale, height: video.height * scale };
}

type SongVideoProps = { uri: string; onReady: () => void; style?: StyleProp<ViewStyle> };

/**
 * The playing song's video, without sound. The audio engine keeps playing the song and this follows
 * it, so showing it never interrupts the music, and tempo, pitch, EQ and loops work on videos too.
 */
export function SongVideo({ uri, onReady, style }: SongVideoProps) {
  const { tempo } = useSound();
  const picture = useRef<VideoPictureRef>(null);

  const follow = useEffectEvent(() => {
    picture.current?.follow(audioEngine.position, tempo, audioEngine.isSounding).catch(() => {});
  });
  useEffect(() => {
    const timer = setInterval(() => follow(), FOLLOW_INTERVAL_MS);
    return () => clearInterval(timer);
  }, []);

  return (
    <VideoPicture
      ref={picture}
      source={uri}
      onReady={onReady}
      accessibilityLabel="Video"
      style={style}
    />
  );
}
