import type { PropsWithChildren, ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type ScrollViewProps, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, layout } from '@/theme/tokens';

type ScreenProps = PropsWithChildren<{
  scroll?: boolean;
  contentContainerStyle?: ViewStyle;
  header?: ReactNode;
  footerInset?: number;
  style?: ViewStyle;
  scrollProps?: ScrollViewProps;
}>;

export function Screen({
  children,
  scroll = true,
  contentContainerStyle,
  header,
  footerInset = 120,
  style,
  scrollProps,
}: ScreenProps) {
  const insets = useSafeAreaInsets();
  const topInset = Math.max(insets.top, 12);

  if (!scroll) {
    return (
      <View style={[styles.root, { paddingTop: topInset }, style]}>
        {header}
        <View style={[styles.flex, contentContainerStyle]}>{children}</View>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingTop: topInset, paddingBottom: footerInset + insets.bottom },
          contentContainerStyle,
        ]}
        {...scrollProps}
        style={style}>
        {header}
        {children}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  content: {
    paddingHorizontal: layout.gutter,
    gap: 18,
  },
});
