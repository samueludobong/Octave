import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { StyleSheet } from 'react-native';
import { Pressable } from 'react-native-gesture-handler';

type IconButtonProps = {
  icon: SymbolViewProps['name'];
  label: string;
  size?: number;
  color?: string;
  weight?: 'light' | 'regular' | 'semibold';
  selected?: boolean;
  onPress?: () => void;
};

/** Uses the gesture library's Pressable so a swipe that starts on the button doesn't press it. */
export function IconButton({
  icon,
  label,
  size = 24,
  color = '#fff',
  weight = 'regular',
  selected,
  onPress,
}: IconButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
      <SymbolView name={icon} size={size} tintColor={color} weight={weight} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.5,
  },
});
