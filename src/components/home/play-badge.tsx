import { SymbolView } from 'expo-symbols';
import { StyleSheet, View } from 'react-native';

import { Brand } from '@/constants/brand';

/** Glowing red play/pause circle. Decorative: the parent handles presses. */
export function PlayBadge({ isPlaying, size }: { isPlaying: boolean; size: number }) {
  return (
    <View style={[styles.badge, { width: size, height: size, borderRadius: size / 2 }]}>
      <SymbolView
        name={
          isPlaying
            ? { ios: 'pause.fill', android: 'pause', web: 'pause' }
            : { ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' }
        }
        size={size * 0.42}
        tintColor="#fff"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Brand.red,
    boxShadow: Brand.redGlow,
  },
});
