import { StyleSheet, View } from 'react-native';

import { Brand } from '@/constants/brand';

/** Keeps silent parts visible. */
const MIN_BAR = 0.12;

type WaveformProps = { bars: number[]; progress: number; height: number };

export function Waveform({ bars, progress, height }: WaveformProps) {
  return (
    <View style={[styles.row, { height }]}>
      {bars.map((bar, index) => (
        <View
          key={index}
          style={{
            width: 1.5,
            height: Math.max(bar, MIN_BAR) * height,
            borderRadius: 1,
            backgroundColor:
              index / bars.length < progress ? Brand.red : 'rgba(255,255,255,0.7)',
          }}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
