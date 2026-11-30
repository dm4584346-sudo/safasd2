import type { PropsWithChildren } from 'react';
import { StyleSheet, View, type ViewProps } from 'react-native';

import { AppText } from './AppText';
import { colors, radius, spacing } from '@/theme/tokens';

type CardProps = ViewProps & {
  padded?: boolean;
  tone?: 'surface' | 'alt' | 'purple' | 'outline';
  radiusSize?: keyof typeof radius;
};

export function Card({
  children,
  padded = true,
  tone = 'surface',
  radiusSize = 'xl',
  style,
  ...rest
}: PropsWithChildren<CardProps>) {
  return (
    <View
      {...rest}
      style={[
        styles.base,
        { borderRadius: radius[radiusSize] },
        tone === 'alt' && styles.alt,
        tone === 'purple' && styles.purple,
        tone === 'outline' && styles.outline,
        padded && styles.padded,
        style,
      ]}>
      {children}
    </View>
  );
}

type SectionHeaderProps = {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
};

export function SectionHeader({ title, subtitle, action }: SectionHeaderProps) {
  return (
    <View style={styles.sectionHeader}>
      <View style={styles.sectionTitles}>
        <AppText variant="heading">{title}</AppText>
        {subtitle ? <AppText variant="caption">{subtitle}</AppText> : null}
      </View>
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  alt: {
    backgroundColor: colors.surfaceAlt,
  },
  purple: {
    backgroundColor: colors.surface,
    borderColor: colors.purpleLine,
  },
  outline: {
    backgroundColor: 'transparent',
    borderColor: colors.borderStrong,
  },
  padded: {
    padding: spacing.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  sectionTitles: {
    gap: 2,
    flexShrink: 1,
  },
});
