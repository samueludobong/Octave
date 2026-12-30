import { useEffect, useEffectEvent, useState } from 'react';
import { Image, Platform } from 'react-native';
import { AudioManager, PlaybackNotificationManager } from 'react-native-audio-api';

import { audioEngine } from '@/audio/engine';
import { usePlayer } from '@/context/player';
import { useSound } from '@/context/sound';

const CONTROLS = ['play', 'pause', 'nextTrack', 'previousTrack', 'seekTo'] as const;

const ignore = (error: unknown) => console.warn('Lock screen controls failed', error);

/**
 * Shows the song on the lock screen and in Control Center, and follows their buttons, calls and
 * unplugged headphones. Returns a function to call after a seek.
 */
export function useSystemControls(seek: (seconds: number) => void) {
  const { track, isPlaying, play, pause, next, previous } = usePlayer();
  const { tempo } = useSound();

  // Waits for the first play, so opening the app doesn't replace another app's controls.
  const [hasPlayed, setHasPlayed] = useState(false);
  if (isPlaying && !hasPlayed) setHasPlayed(true);

  const update = useEffectEvent(() => {
    if (!hasPlayed || Platform.OS === 'web') return;
    if (!track) {
      PlaybackNotificationManager.hide().catch(ignore);
      return;
    }
    const artwork =
      typeof track.cover === 'number'
        ? Image.resolveAssetSource(track.cover)?.uri
        : track.cover.uri;
    PlaybackNotificationManager.show({
      title: track.title,
      artist: track.artist,
      album: track.album,
      artwork,
      duration: track.durationSeconds,
      elapsedTime: audioEngine.position,
      speed: tempo,
      state: isPlaying ? 'playing' : 'paused',
    }).catch(ignore);
  });

  useEffect(
    () => update(),
    [hasPlayed, isPlaying, tempo, track?.id, track?.title, track?.artist, track?.coverFile]
  );

  const onPlay = useEffectEvent(play);
  const onPause = useEffectEvent(pause);
  const onNext = useEffectEvent(next);
  const onPrevious = useEffectEvent(previous);
  const onSeek = useEffectEvent(seek);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    for (const control of CONTROLS) {
      PlaybackNotificationManager.enableControl(control, true).catch(ignore);
    }
    AudioManager.observeAudioInterruptions(true);

    const subscriptions = [
      PlaybackNotificationManager.addEventListener('playbackNotificationPlay', () => onPlay()),
      PlaybackNotificationManager.addEventListener('playbackNotificationPause', () => onPause()),
      PlaybackNotificationManager.addEventListener('playbackNotificationNextTrack', () => onNext()),
      PlaybackNotificationManager.addEventListener('playbackNotificationPreviousTrack', () =>
        onPrevious()
      ),
      PlaybackNotificationManager.addEventListener('playbackNotificationSeekTo', ({ value }) =>
        onSeek(value)
      ),
      AudioManager.addSystemEventListener('interruption', ({ type, shouldResume }) => {
        if (type === 'began') onPause();
        else if (shouldResume) onPlay();
      }),
      AudioManager.addSystemEventListener('routeChange', ({ reason }) => {
        if (reason === 'OldDeviceUnavailable') onPause();
      }),
    ];
    return () => subscriptions.forEach((subscription) => subscription.remove());
  }, []);
}
