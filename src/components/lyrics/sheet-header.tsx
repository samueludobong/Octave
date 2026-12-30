import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Brand } from '@/constants/brand';

type SheetHeaderProps = {
  heading: string;
  /** The song the sheet is about. Gives way to the detail when there isn't room for both. */
  title: string;
  detail: string;
  /** Goes at the top right. */
  children?: ReactNode;
};

export function SheetHeader({ heading, title, detail, children }: SheetHeaderProps) {
  return (
    <View style={styles.header}>
      <View style={styles.text}>
        <Text accessibilityRole="header" style={styles.heading}>
          {heading}
        </Text>
        <View accessible style={styles.about}>
          <Text numberOfLines={1} style={[styles.detail, styles.title]}>
            For {title}
          </Text>
          <Text style={styles.detail}> · {detail}</Text>
        </View>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingHorizontal: 20,
  },
  text: {
    flex: 1,
    gap: 3,
  },
  heading: {
    color: Brand.text,
    fontSize: 20,
    fontWeight: '700',
  },
  about: {
    flexDirection: 'row',
  },
  title: {
    flexShrink: 1,
  },
  detail: {
    color: Brand.textMuted,
    fontSize: 14,
  },
});
