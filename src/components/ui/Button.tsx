import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import type { ComponentProps } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View, type ViewStyle } from 'react-native';

import { AppText } from './AppText';
import { colors, gradients, radius, spacing } from '@/theme/tokens';

type IconName = ComponentProps<typeof Ionicons>['name'];

type ButtonProps = {
  label: string;
  onPress?: () => void;
  icon?: IconName;
  iconPosition?: 'left' | 'right';
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  size?: 'md' | 'lg';
  style?: ViewStyle;
};

function pressFeedback() {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

export function PrimaryButton({
  label,
  onPress,
  icon,
  iconPosition = 'right',
  disabled,
  loading,
  fullWidth = true,
  size = 'lg',
  style,
}: ButtonProps) {
  const inactive = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      disabled={inactive}
      onPress={() => {
        pressFeedback();
        onPress?.();
      }}
      style={({ pressed }) => [
        styles.pressable,
        fullWidth && styles.fullWidth,
        inactive && styles.disabled,
        pressed && !inactive && styles.pressed,
        style,
      ]}>
      <LinearGradient
        colors={gradients.purple}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.base, size === 'lg' ? styles.lg : styles.md]}>
        {loading ? <ActivityIndicator color="#FFFFFF" size="small" /> : null}
        {!loading && icon && iconPosition === 'left' ? <Ionicons name={icon} size={18} color="#FFFFFF" /> : null}
        <AppText variant={size === 'lg' ? 'subheading' : 'bodyStrong'} color="#FFFFFF">
          {label}
        </AppText>
        {!loading && icon && iconPosition === 'right' ? <Ionicons name={icon} size={18} color="#FFFFFF" /> : null}
      </LinearGradient>
    </Pressable>
  );
}

export function SecondaryButton({
  label,
  onPress,
  icon,
  disabled,
  fullWidth = true,
  size = 'md',
  active,
  style,
}: ButtonProps & { active?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled, selected: !!active }}
      disabled={disabled}
      onPress={() => {
        pressFeedback();
        onPress?.();
      }}
      style={({ pressed }) => [
        styles.pressable,
        fullWidth && styles.fullWidth,
        disabled && styles.disabled,
        pressed && styles.pressed,
        style,
      ]}>
      <View
        style={[
          styles.base,
          styles.secondary,
          size === 'lg' ? styles.lg : styles.md,
          active && styles.secondaryActive,
        ]}>
        {icon ? (
          <Ionicons name={icon} size={16} color={active ? colors.purpleBright : colors.textSecondary} />
        ) : null}
        <AppText variant="bodyStrong" color={active ? colors.purpleBright : colors.text}>
          {label}
        </AppText>
      </View>
    </Pressable>
  );
}

export function GhostButton({ label, onPress, icon, style }: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        pressFeedback();
        onPress?.();
      }}
      style={({ pressed }) => [styles.ghost, pressed && styles.pressed, style]}>
      {icon ? <Ionicons name={icon} size={15} color={colors.purpleBright} /> : null}
      <AppText variant="bodyStrong" color={colors.purpleBright}>
        {label}
      </AppText>
    </Pressable>
  );
}

export function IconButton({
  icon,
  onPress,
  size = 38,
  variant = 'surface',
}: {
  icon: IconName;
  onPress: () => void;
  size?: number;
  variant?: 'surface' | 'ghost';
}) {
  return (
    <Pressable
      accessibilityRole="button"
      hitSlop={8}
      onPress={() => {
        pressFeedback();
        onPress();
      }}
      style={({ pressed }) => [
        styles.iconButton,
        { width: size, height: size, borderRadius: size / 2 },
        variant === 'surface' ? styles.iconSurface : styles.iconGhost,
        pressed && styles.pressed,
      ]}>
      <Ionicons name={icon} size={size * 0.45} color={colors.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressable: {
    alignSelf: 'center',
  },
  fullWidth: {
    alignSelf: 'stretch',
  },
  base: {
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
  },
  lg: {
    paddingVertical: 16,
    paddingHorizontal: spacing.xl,
  },
  md: {
    paddingVertical: 11,
    paddingHorizontal: spacing.base,
  },
  secondary: {
    backgroundColor: colors.surfaceAlt,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.borderStrong,
  },
  secondaryActive: {
    backgroundColor: colors.purpleSoft,
    borderColor: colors.purpleLine,
  },
  ghost: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    paddingVertical: 4,
  },
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.8,
    transform: [{ scale: 0.985 }],
  },
  iconButton: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
  iconSurface: {
    backgroundColor: colors.surfaceAlt,
    borderColor: colors.border,
  },
  iconGhost: {
    backgroundColor: 'transparent',
    borderColor: 'transparent',
  },
});
