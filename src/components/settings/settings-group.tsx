import { SymbolView } from 'expo-symbols';
import { Children, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Brand } from '@/constants/brand';

/** A titled card of rows with lines between them. */
export function SettingsGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.group}>
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      <View style={styles.card}>
        {Children.toArray(children).map((row, index) => (
          <View key={index} style={index > 0 && styles.line}>
            {row}
          </View>
        ))}
      </View>
    </View>
  );
}

type SettingsRowProps = {
  label: string;
  value?: string;
  /** Makes the row a button. */
  onPress?: () => void;
  /** Goes at the end, such as a switch. */
  children?: ReactNode;
};

export function SettingsRow({ label, value, onPress, children }: SettingsRowProps) {
  const content = (
    <>
      <Text style={styles.label}>{label}</Text>
      {value && <Text style={styles.value}>{value}</Text>}
      {children}
      {onPress && (
        <SymbolView
          name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
          size={13}
          tintColor={Brand.textMuted}
        />
      )}
    </>
  );
  if (!onPress) {
    return (
      <View accessible={!children} style={styles.row}>
        {content}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  group: {
    gap: 8,
  },
  title: {
    paddingHorizontal: 16,
    color: Brand.textMuted,
    fontSize: 14,
    fontWeight: '600',
  },
  card: {
    overflow: 'hidden',
    borderRadius: 24,
    borderCurve: 'continuous',
    backgroundColor: Brand.surface,
  },
  line: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.14)',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 50,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  pressed: {
    backgroundColor: Brand.hairline,
  },
  label: {
    flex: 1,
    color: Brand.text,
    fontSize: 16,
  },
  value: {
    color: Brand.textMuted,
    fontSize: 16,
  },
});
