import { StyleSheet, Text, View } from 'react-native';

import { audioEngine } from '@/audio/engine';
import { PillButton } from '@/components/pill-button';
import { TimingDial } from '@/components/lyrics/timing-dial';
import { IconButton } from '@/components/now-playing/icon-button';
import { MiniLyric } from '@/components/now-playing/mini-lyric';
import { PlayButton } from '@/components/now-playing/play-button';
import { SKIP_BUTTON_SIZE, SkipButton } from '@/components/now-playing/skip-button';
import { Brand } from '@/constants/brand';
import { usePlayer } from '@/context/player';
import { setLyricsOffset, type SavedLyrics } from '@/data/lyrics';
import type { Track } from '@/data/tracks';
import { formatOffset } from '@/utils/format-time';
import { shiftLines, type LyricLine } from '@/utils/lyric-lines';

const STEP = 0.1;

type TimingPanelProps = { track: Track; lyrics: SavedLyrics & { lines: LyricLine[] } };

/** Moves synced lyrics to fit the song, with the song playing along to hear when they do. */
export function TimingPanel({ track, lyrics }: TimingPanelProps) {
  const { track: current, isPlaying, playTrack } = usePlayer();
  const isCurrent = current?.id === track.id;

  const { lines, checkedAt, offset = 0 } = lyrics;
  const limit = Math.ceil(track.durationSeconds);

  const change = (seconds: number) => {
    // Whole tenths, so repeated nudges don't build up rounding errors.
    const rounded = Math.round(seconds / STEP) / 10;
    setLyricsOffset(track.id, Math.min(Math.max(rounded, -limit), limit));
  };

  return (
    <View style={styles.panel}>
      <View style={styles.labels}>
        <Text accessibilityRole="header" style={styles.label}>
          Timing
        </Text>
        <Text style={styles.value}>{formatOffset(offset)}</Text>
      </View>
      <Text style={styles.hint}>
        Add time if the lyrics come too early, such as in a video that starts before the song does.
      </Text>

      <View style={styles.preview}>
        {isCurrent ? (
          <>
            <SkipButton direction="back" />
            <MiniLyric
              key={checkedAt}
              lines={shiftLines(lines, offset)}
              align="center"
              style={styles.line}
            />
          </>
        ) : (
          <Text style={styles.prompt}>Play it to check the timing.</Text>
        )}
        <PlayButton
          isPlaying={isCurrent && isPlaying}
          iconSize={19}
          onPress={() => playTrack(track.id)}
          style={styles.play}
        />
      </View>

      <View style={styles.controls}>
        <IconButton
          icon={{ ios: 'minus', android: 'remove', web: 'remove' }}
          label="Lyrics earlier"
          size={18}
          onPress={() => change(offset - STEP)}
        />
        <TimingDial value={offset} limit={limit} onChange={change} />
        <IconButton
          icon={{ ios: 'plus', android: 'add', web: 'add' }}
          label="Lyrics later"
          size={18}
          onPress={() => change(offset + STEP)}
        />
      </View>

      <View style={styles.buttons}>
        <PillButton label="Reset" disabled={offset === 0} onPress={() => change(0)} />
        <PillButton
          label="First line starts now"
          disabled={!isCurrent}
          onPress={() => change(audioEngine.position - lines[0].start)}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    paddingTop: 18,
    paddingBottom: 14,
    paddingHorizontal: 20,
  },
  labels: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  label: {
    color: Brand.text,
    fontSize: 17,
    fontWeight: '600',
  },
  value: {
    color: Brand.red,
    fontSize: 22,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  hint: {
    marginTop: 2,
    color: Brand.textMuted,
    fontSize: 14,
    lineHeight: 19,
  },
  preview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 16,
  },
  line: {
    flex: 1,
    height: 48,
  },
  prompt: {
    flex: 1,
    // Keeps it in the middle, as if there were a button on both sides.
    marginLeft: SKIP_BUTTON_SIZE + 12,
    color: Brand.textMuted,
    fontSize: 15,
    lineHeight: 20,
    textAlign: 'center',
  },
  play: {
    width: SKIP_BUTTON_SIZE,
    height: SKIP_BUTTON_SIZE,
    borderRadius: SKIP_BUTTON_SIZE / 2,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
    marginHorizontal: -14,
  },
  buttons: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    marginTop: 8,
  },
});
