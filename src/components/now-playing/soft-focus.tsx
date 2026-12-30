import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';

type SoftFocusProps = { radius: number; children: ReactElement };

/** Fills its parent with a blurred copy of its content. Android 11 and older show it sharp. */
export function SoftFocus({ radius, children }: SoftFocusProps) {
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { filter: [{ blur: radius }] }]}>
      {children}
    </View>
  );
}
