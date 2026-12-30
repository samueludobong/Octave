import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Brand } from '@/constants/brand';

type EditOptionProps = {
  icon: SymbolViewProps['name'];
  title: string;
  detail: string;
  disabled?: boolean;
  onPress: () => void;
};

export function EditOption({ icon, title, detail, disabled = false, onPress }: EditOptionProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={detail}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.option,
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}>
      <View style={styles.icon}>
        <SymbolView name={icon} size={19} tintColor={Brand.red} />
      </View>
      <View style={styles.text}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.detail}>{detail}</Text>
      </View>
      <SymbolView
        name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
        size={13}
        tintColor={Brand.textMuted}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  pressed: {
    backgroundColor: Brand.hairline,
  },
  disabled: {
    opacity: 0.4,
  },
  icon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Brand.hairline,
  },
  text: {
    flex: 1,
    gap: 2,
  },
  title: {
    color: Brand.text,
    fontSize: 16,
    fontWeight: '600',
  },
  detail: {
    color: Brand.textMuted,
    fontSize: 13.5,
    lineHeight: 18,
  },
});
