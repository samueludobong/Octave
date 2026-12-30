import { StyleSheet, Text, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';

import { Brand } from '@/constants/brand';
import { EQ_MAX_DB } from '@/constants/eq';

const TRACK_HEIGHT = 170;
const THUMB_SIZE = 24;
const TRAVEL = TRACK_HEIGHT - THUMB_SIZE;

const clampGain = (gain: number) =>
  Math.min(EQ_MAX_DB, Math.max(-EQ_MAX_DB, Math.round(gain)));

type EqFaderProps = { label: string; gain: number; onChange: (gain: number) => void };

/** Vertical fader for one EQ band, filled from the 0 dB centre line. */
export function EqFader({ label, gain, onChange }: EqFaderProps) {
  const setFromTouch = (y: number) =>
    onChange(clampGain(EQ_MAX_DB - ((y - THUMB_SIZE / 2) / TRAVEL) * EQ_MAX_DB * 2));

  const pan = usePanGesture({
    // Activates on touch down, so the sheet's own drag never takes over.
    minDistance: 0,
    runOnJS: true,
    onBegin: (event) => setFromTouch(event.y),
    onUpdate: (event) => setFromTouch(event.y),
  });

  const offset = (gain / EQ_MAX_DB) * (TRAVEL / 2);
  const gainText = `${gain > 0 ? '+' : ''}${gain}`;

  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={`${label} hertz`}
      accessibilityValue={{ text: `${gainText} decibels` }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(event) =>
        onChange(clampGain(gain + (event.nativeEvent.actionName === 'increment' ? 1 : -1)))
      }
      style={styles.band}>
      <Text style={[styles.gain, gain !== 0 && styles.activeGain]}>{gainText}</Text>
      <GestureDetector gesture={pan}>
        <View collapsable={false} style={styles.touchArea}>
          <View style={styles.track} />
          <View
            style={[
              styles.fill,
              { height: Math.abs(offset), top: TRACK_HEIGHT / 2 - Math.max(offset, 0) },
            ]}
          />
          <View style={[styles.thumb, { top: TRAVEL / 2 - offset }]} />
        </View>
      </GestureDetector>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  band: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  gain: {
    color: Brand.textMuted,
    fontSize: 12.5,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  activeGain: {
    color: Brand.red,
  },
  touchArea: {
    width: '100%',
    height: TRACK_HEIGHT,
    alignItems: 'center',
  },
  track: {
    position: 'absolute',
    top: 0,
    width: 5,
    height: TRACK_HEIGHT,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  fill: {
    position: 'absolute',
    width: 5,
    backgroundColor: Brand.red,
  },
  thumb: {
    position: 'absolute',
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: THUMB_SIZE / 2,
    backgroundColor: '#fff',
    boxShadow: '0px 2px 6px rgba(0,0,0,0.4)',
  },
  label: {
    color: Brand.textMuted,
    fontSize: 12,
  },
});
