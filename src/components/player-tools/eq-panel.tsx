import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { EqFader } from '@/components/player-tools/eq-fader';
import { Brand } from '@/constants/brand';
import { EQ_LABELS } from '@/constants/eq';
import { EQ_PRESETS, useSound, type EqPreset } from '@/context/sound';

const PRESET_NAMES = Object.keys(EQ_PRESETS) as EqPreset[];

export function EqPanel() {
  const { eq, setEqBand, applyEqPreset } = useSound();

  return (
    <View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.presets}>
        {PRESET_NAMES.map((name) => {
          const isActive = EQ_PRESETS[name].every((gain, band) => gain === eq[band]);
          return (
            <Pressable
              key={name}
              accessibilityRole="button"
              accessibilityState={{ selected: isActive }}
              onPress={() => applyEqPreset(name)}
              style={[styles.preset, isActive && styles.activePreset]}>
              <Text style={[styles.presetLabel, isActive && styles.activePresetLabel]}>{name}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={styles.faders}>
        {EQ_LABELS.map((band, index) => (
          <EqFader
            key={band}
            label={band}
            gain={eq[index]}
            onChange={(gain) => setEqBand(index, gain)}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  presets: {
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 6,
  },
  preset: {
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 18,
    backgroundColor: Brand.hairline,
  },
  activePreset: {
    backgroundColor: '#fff',
  },
  presetLabel: {
    color: Brand.text,
    fontSize: 14,
    fontWeight: '600',
  },
  activePresetLabel: {
    color: '#000',
  },
  faders: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingTop: 12,
  },
});
