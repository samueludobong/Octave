import { MaskedView } from '@expo/ui/community/masked-view';
import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

type FadedEdgesProps = {
  /** Height of the fade at each edge, in points. */
  top: number;
  bottom: number;
  children: ReactNode;
};

/** Fills its parent, fading its content out at the top and bottom instead of cutting it off. */
export function FadedEdges({ top, bottom, children }: FadedEdgesProps) {
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);

  return (
    <View
      onLayout={({ nativeEvent: { layout } }) =>
        setSize({ width: layout.width, height: layout.height })
      }
      style={StyleSheet.absoluteFill}>
      {size && (
        <MaskedView
          style={size}
          maskElement={
            <View
              style={[
                size,
                {
                  // Eased, since a straight fade still shows where it starts.
                  experimental_backgroundImage: `linear-gradient(to bottom, transparent, rgba(0,0,0,0.25) ${top * 0.4}px, black ${top}px, black ${size.height - bottom}px, rgba(0,0,0,0.25) ${size.height - bottom * 0.4}px, transparent)`,
                },
              ]}
            />
          }>
          <View style={size}>{children}</View>
        </MaskedView>
      )}
    </View>
  );
}
