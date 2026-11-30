import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';

import { AppText } from './AppText';
import { colors, spacing } from '@/theme/tokens';

type IconName = ComponentProps<typeof Ionicons>['name'];

export function StatTile({
  label,
  value,
  hint,
  icon,
  accent = colors.purpleBright,
  style,
}: {
  label: string;
  value: string;
  hint?: string;
  icon?: IconName;
  accent?: string;
  style?: ViewStyle;
}) {
  return (
    <View style={[styles.tile, style]}>
      <View style={styles.tileHeader}>
        <AppText variant="label">{label}</AppText>
        {icon ? <Ionicons name={icon} size={14} color={accent} /> : null}
      </View>
      <AppText variant="title" style={styles.value}>
        {value}
      </AppText>
      {hint ? (
        <AppText variant="caption" numberOfLines={1}>
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

export function EmptyState({
  icon = 'sparkles-outline',
  title,
  description,
  action,
}: {
  icon?: IconName;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Ionicons name={icon} size={22} color={colors.purpleBright} />
      </View>
      <AppText variant="subheading" style={{ textAlign: 'center' }}>
        {title}
      </AppText>
      {description ? (
        <AppText variant="caption" style={{ textAlign: 'center', maxWidth: 260 }}>
          {description}
        </AppText>
      ) : null}
      {action}
    </View>
  );
}

export function Divider({ style }: { style?: ViewStyle }) {
  return <View style={[styles.divider, style]} />;
}

export function KeyValueRow({ label, value, accent }: { label: string; value: string; accent?: string }) {
  return (
    <View style={styles.kvRow}>
      <AppText variant="body">{label}</AppText>
      <AppText variant="bodyStrong" color={accent}>
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    gap: 4,
    padding: spacing.base,
    borderRadius: 18,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    minWidth: 140,
  },
  tileHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  value: {
    fontSize: 24,
    lineHeight: 28,
  },
  empty: {
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.base,
  },
  emptyIcon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.purpleSoft,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.purpleLine,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
    width: '100%',
  },
  kvRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.md,
  },
});
