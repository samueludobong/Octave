import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { Brand } from '@/constants/brand';
import { useLibrary } from '@/context/library';

/** Shows how far an import has got. Takes no space the rest of the time. */
export function ImportStatus() {
  const { importProgress } = useLibrary();
  if (!importProgress) return null;
  const { current, total } = importProgress;

  return (
    <View accessible accessibilityLiveRegion="polite" style={styles.row}>
      <ActivityIndicator color={Brand.red} />
      <Text style={styles.text}>
        {total === 1 ? 'Importing song…' : `Importing ${current} of ${total}…`}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  text: {
    color: Brand.textMuted,
    fontSize: 15,
  },
});
