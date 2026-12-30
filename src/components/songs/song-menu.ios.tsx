import { Button, Host, Image, Menu } from '@expo/ui/swift-ui';
import { accessibilityLabel, contentShape, frame, shapes } from '@expo/ui/swift-ui/modifiers';
import { StyleSheet } from 'react-native';

import type { SongMenuProps } from '@/components/songs/song-menu';
import { Brand } from '@/constants/brand';

const WIDTH = 44;
const HEIGHT = 48;

/** Built from SwiftUI views because the cross-platform menu can't be labelled for VoiceOver. */
export function SongMenu({
  label,
  color = Brand.textMuted,
  onEdit,
  onDelete,
}: SongMenuProps) {
  return (
    <Host style={styles.button}>
      <Menu
        label={
          <Image
            systemName="ellipsis"
            size={17}
            color={color}
            modifiers={[
              frame({ width: WIDTH, height: HEIGHT }),
              contentShape(shapes.rectangle()),
            ]}
          />
        }
        modifiers={[accessibilityLabel(label)]}>
        <Button label="Edit Metadata" systemImage="pencil" onPress={onEdit} />
        {onDelete && (
          <Button label="Delete" systemImage="trash" role="destructive" onPress={onDelete} />
        )}
      </Menu>
    </Host>
  );
}

const styles = StyleSheet.create({
  button: {
    width: WIDTH,
    height: HEIGHT,
  },
});
