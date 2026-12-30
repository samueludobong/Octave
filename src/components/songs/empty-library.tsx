import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Brand } from '@/constants/brand';
import { useLibrary } from '@/context/library';

/** Invites the first import. */
export function EmptyLibrary() {
  const { importProgress, importSongs } = useLibrary();

  return (
    <View style={styles.container}>
      <View style={styles.record}>
        <Image
          source={require('@/assets/images/brand/turntable-record.png')}
          style={StyleSheet.absoluteFill}
        />
      </View>
      <Text accessibilityRole="header" style={styles.title}>
        No songs yet
      </Text>
      <Text style={styles.message}>
        Import music from your files, then change its pitch, tempo and EQ.
      </Text>
      <Pressable
        accessibilityRole="button"
        disabled={importProgress !== null}
        onPress={importSongs}
        style={({ pressed }) => [
          styles.button,
          (pressed || importProgress !== null) && styles.dimmed,
        ]}>
        <Text style={styles.buttonLabel}>{importProgress ? 'Importing…' : 'Import music'}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingTop: 90,
    paddingHorizontal: 40,
  },
  record: {
    width: 132,
    height: 132,
    borderRadius: 66,
    boxShadow: '0px 0px 60px rgba(251,46,91,0.45)',
  },
  title: {
    marginTop: 30,
    color: Brand.text,
    fontSize: 24,
    fontWeight: '700',
  },
  message: {
    marginTop: 8,
    color: Brand.textMuted,
    fontSize: 16,
    lineHeight: 22,
    textAlign: 'center',
  },
  button: {
    marginTop: 26,
    paddingHorizontal: 26,
    paddingVertical: 14,
    borderRadius: 26,
    backgroundColor: Brand.red,
    boxShadow: Brand.redGlow,
  },
  dimmed: {
    opacity: 0.6,
  },
  buttonLabel: {
    color: Brand.text,
    fontSize: 17,
    fontWeight: '600',
  },
});
