import { StyleSheet, Text, View } from 'react-native';

import { Brand } from '@/constants/brand';

/** Stand-in for tabs that haven't been designed yet. */
export function EmptyTab({ title }: { title: string }) {
  return (
    <View style={styles.screen}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>Coming soon</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Brand.background,
  },
  title: {
    color: Brand.text,
    fontSize: 22,
    fontWeight: '700',
  },
  message: {
    color: Brand.textMuted,
    fontSize: 15,
  },
});
