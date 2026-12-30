import { Host, RNHostView, ZStack } from '@expo/ui/swift-ui';
import { blur } from '@expo/ui/swift-ui/modifiers';
import type { ReactElement } from 'react';
import { StyleSheet } from 'react-native';

type SoftFocusProps = { radius: number; children: ReactElement };

/**
 * Fills its parent with a blurred copy of its content.
 * Uses SwiftUI because React Native's own blur filter is off by default on iOS.
 */
export function SoftFocus({ radius, children }: SoftFocusProps) {
  return (
    <Host ignoreSafeArea="all" pointerEvents="none" style={StyleSheet.absoluteFill}>
      <ZStack modifiers={[blur(radius)]}>
        <RNHostView>{children}</RNHostView>
      </ZStack>
    </Host>
  );
}
