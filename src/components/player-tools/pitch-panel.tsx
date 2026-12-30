import { Slider } from '@expo/ui/community/slider';
import { StyleSheet, Text, View } from 'react-native';

import { IconButton } from '@/components/now-playing/icon-button';
import { ResetButton } from '@/components/player-tools/reset-button';
import { Brand } from '@/constants/brand';
import { useSound } from '@/context/sound';

type StepSliderProps = {
  label: string;
  valueText: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
};

function StepSlider({ label, valueText, value, min, max, step, onChange }: StepSliderProps) {
  // Snap to the step so repeated nudges don't build up rounding errors.
  const change = (next: number) => {
    const snapped = Number((Math.round(next / step) * step).toFixed(2));
    onChange(Math.min(max, Math.max(min, snapped)));
  };

  return (
    <View>
      <View style={styles.labels}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.value}>{valueText}</Text>
      </View>
      <View style={styles.controls}>
        <IconButton
          icon={{ ios: 'minus', android: 'remove', web: 'remove' }}
          label={`Lower ${label.toLowerCase()}`}
          size={18}
          onPress={() => change(value - step)}
        />
        <Slider
          value={value}
          minimumValue={min}
          maximumValue={max}
          minimumTrackTintColor={Brand.red}
          onValueChange={change}
          style={styles.slider}
        />
        <IconButton
          icon={{ ios: 'plus', android: 'add', web: 'add' }}
          label={`Raise ${label.toLowerCase()}`}
          size={18}
          onPress={() => change(value + step)}
        />
      </View>
    </View>
  );
}

export function PitchPanel() {
  const { tempo, pitch, setTempo, setPitch } = useSound();

  return (
    <View style={styles.panel}>
      <StepSlider
        label="Tempo"
        valueText={`${tempo.toFixed(2)}×`}
        value={tempo}
        min={0.5}
        max={1.5}
        step={0.01}
        onChange={setTempo}
      />
      <StepSlider
        label="Pitch"
        valueText={`${pitch > 0 ? '+' : ''}${pitch.toFixed(1)} st`}
        value={pitch}
        min={-12}
        max={12}
        step={0.1}
        onChange={setPitch}
      />
      <ResetButton
        disabled={tempo === 1 && pitch === 0}
        onPress={() => {
          setTempo(1);
          setPitch(0);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    gap: 22,
    paddingTop: 14,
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
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: -14,
  },
  slider: {
    flex: 1,
    height: 40,
  },
});
