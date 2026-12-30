import { MenuView } from '@expo/ui/community/menu';
import { SymbolView } from 'expo-symbols';
import { StyleSheet, View } from 'react-native';

import { Brand } from '@/constants/brand';

export type SongMenuProps = {
  label: string;
  color?: string;
  onEdit: () => void;
  /** Left out where the song can't be deleted from. */
  onDelete?: () => void;
};

/** The "…" button on a song. iOS has its own version, in song-menu.ios.tsx. */
export function SongMenu({
  label,
  color = Brand.textMuted,
  onEdit,
  onDelete,
}: SongMenuProps) {
  return (
    <MenuView
      actions={[
        { id: 'edit', title: 'Edit Metadata' },
        ...(onDelete
          ? [{ id: 'delete', title: 'Delete', attributes: { destructive: true } }]
          : []),
      ]}
      onPressAction={({ nativeEvent }) =>
        nativeEvent.event === 'delete' ? onDelete?.() : onEdit()
      }>
      <View accessible accessibilityRole="button" accessibilityLabel={label} style={styles.button}>
        <SymbolView
          name={{ ios: 'ellipsis', android: 'more_horiz', web: 'more_horiz' }}
          size={20}
          tintColor={color}
        />
      </View>
    </MenuView>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 44,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
