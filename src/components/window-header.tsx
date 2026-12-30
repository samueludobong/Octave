import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Glass } from '@/components/now-playing/glass';
import { IconButton } from '@/components/now-playing/icon-button';
import { Brand } from '@/constants/brand';

type WindowHeaderProps = {
  heading: string;
  /** The song the window is about. */
  title: string;
  onClose: () => void;
  /** Goes at the top right. */
  children?: ReactNode;
};

export function WindowHeader({ heading, title, onClose, children }: WindowHeaderProps) {
  return (
    <View style={styles.header}>
      <Glass isInteractive style={styles.close}>
        <IconButton
          icon={{ ios: 'xmark', android: 'close', web: 'close' }}
          label="Close"
          size={17}
          onPress={onClose}
        />
      </Glass>
      <View style={styles.text}>
        <Text accessibilityRole="header" numberOfLines={1} style={styles.heading}>
          {heading}
        </Text>
        <Text numberOfLines={1} style={styles.title}>
          {title}
        </Text>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 20,
  },
  close: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  text: {
    flex: 1,
  },
  heading: {
    color: Brand.text,
    fontSize: 18,
    fontWeight: '700',
  },
  title: {
    color: Brand.textMuted,
    fontSize: 14,
    lineHeight: 19,
  },
});
