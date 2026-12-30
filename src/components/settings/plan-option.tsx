import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Brand } from '@/constants/brand';

type PlanOptionProps = {
  name: string;
  detail: string;
  /** Missing until the store answers. */
  price?: string;
  period: string;
  isSelected: boolean;
  onPress: () => void;
};

export function PlanOption({ name, detail, price, period, isSelected, onPress }: PlanOptionProps) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: isSelected }}
      accessibilityLabel={`${name}${price ? `, ${price}${period}` : ''}. ${detail}`}
      onPress={onPress}
      style={[styles.option, isSelected && styles.selected]}>
      <SymbolView
        name={
          isSelected
            ? { ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' }
            : { ios: 'circle', android: 'radio_button_unchecked', web: 'radio_button_unchecked' }
        }
        size={22}
        tintColor={isSelected ? Brand.red : Brand.textMuted}
      />
      <View style={styles.text}>
        <Text style={styles.name}>{name}</Text>
        <Text style={styles.detail}>{detail}</Text>
      </View>
      {price && (
        <Text style={styles.price}>
          {price}
          <Text style={styles.period}>{period}</Text>
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderRadius: 20,
    borderCurve: 'continuous',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  selected: {
    borderColor: Brand.red,
    backgroundColor: 'rgba(251,46,91,0.12)',
  },
  text: {
    flex: 1,
    gap: 2,
  },
  name: {
    color: Brand.text,
    fontSize: 17,
    fontWeight: '600',
  },
  detail: {
    color: Brand.textMuted,
    fontSize: 13.5,
    lineHeight: 18,
  },
  price: {
    color: Brand.text,
    fontSize: 18,
    fontWeight: '700',
  },
  period: {
    color: Brand.textMuted,
    fontSize: 13,
    fontWeight: '500',
  },
});
