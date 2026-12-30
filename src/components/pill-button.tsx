import { Pressable, StyleSheet, Text } from 'react-native';

import { Brand } from '@/constants/brand';

type PillButtonProps = {
  label: string;
  accessibilityLabel?: string;
  disabled?: boolean;
  /** Fills it with the app's red, for the one thing to do next. */
  isMain?: boolean;
  onPress: () => void;
};

export function PillButton({
  label,
  accessibilityLabel,
  disabled = false,
  isMain = false,
  onPress,
}: PillButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      disabled={disabled}
      hitSlop={6}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        isMain && styles.main,
        (pressed || disabled) && styles.dimmed,
      ]}>
      <Text numberOfLines={1} style={styles.label}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  main: {
    backgroundColor: Brand.red,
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
