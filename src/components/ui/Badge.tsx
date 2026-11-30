import type { PropsWithChildren } from 'react';
import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';

import { AppText } from './AppText';
import { colors, radius, spacing } from '@/theme/tokens';

type Tone = 'neutral' | 'purple' | 'red' | 'green' | 'gold';

const tones: Record<Tone, { bg: string; fg: string }> = {
  neutral: { bg: colors.surfaceHigh, fg: colors.textSecondary },
  purple: { bg: colors.purpleSoft, fg: colors.purpleBright },
  red: { bg: colors.redSoft, fg: colors.red },
  green: { bg: colors.greenSoft, fg: colors.green },
  gold: { bg: colors.goldSoft, fg: colors.gold },
};

export function Badge({
  label,
  tone = 'neutral',
  uppercase = true,
}: {
  label: string;
  tone?: Tone;
  uppercase?: boolean;
}) {
  const palette = tones[tone];
  return (
    <View style={[styles.badge, { backgroundColor: palette.bg }]}>
      <AppText
        variant="micro"
        style={{ color: palette.fg, textTransform: uppercase ? 'uppercase' : 'none' }}>
        {label}
      </AppText>
    </View>
  );
}

export function Chip({
  label,
  selected,
  onPress,
  style,
}: PropsWithChildren<{ label: string; selected?: boolean; onPress?: () => void; style?: ViewStyle }>) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityState={onPress ? { selected: !!selected } : undefined}
      style={({ pressed }) => [
        styles.chip,
        selected && { backgroundColor: colors.purpleSoft, borderColor: colors.purpleLine },
        pressed && onPress ? { opacity: 0.75 } : null,
        style,
      ]}>
      <AppText variant="caption" color={selected ? colors.purpleBright : colors.textSecondary}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.pill,
    alignSelf: 'flex-start',
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
});
