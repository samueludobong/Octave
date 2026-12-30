import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import type { Track } from '@/data/tracks';

type CoverBackdropProps = {
  cover: Track['cover'];
  /** How much it's darkened, from 0 to 1. */
  shade: number;
};

/** A song's cover, blurred to fill the screen behind everything else. */
export function CoverBackdrop({ cover, shade }: CoverBackdropProps) {
  return (
    <>
      <Image
        source={cover}
        blurRadius={70}
        contentFit="cover"
        transition={500}
        style={styles.cover}
      />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: `rgba(0,0,0,${shade})` }]} />
    </>
  );
}

const styles = StyleSheet.create({
  // Oversized so the blur never shows soft edges.
  cover: {
    position: 'absolute',
    top: -60,
    bottom: -60,
    left: -60,
    right: -60,
  },
});
