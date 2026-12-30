import { Pressable, StyleSheet, Text } from 'react-native';

import { Brand } from '@/constants/brand';

export function ResetButton({ disabled, onPress }: { disabled: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      hitSlop={8}
      onPress={onPress}
      style={({ pressed }) => [styles.button, (pressed || disabled) && styles.dimmed]}>
      <Text style={styles.label}>Reset</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignSelf: 'center',
    paddingHorizontal: 22,
    paddingVertical: 9,
    borderRadius: 20,
    backgroundColor: Brand.hairline,
  },
  dimmed: {
    opacity: 0.4,
  },
  label: {
    color: Brand.text,
    fontSize: 15,
    fontWeight: '600',
  },
});
