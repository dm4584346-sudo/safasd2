import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { colors, radius, spacing } from '@/theme/tokens';
import { POSITIONS, type Position } from '@/domain/types';

export function RoleSelector({
  value,
  onChange,
  exclude = [],
  label,
}: {
  value: Position;
  onChange: (next: Position) => void;
  exclude?: Position[];
  label?: string;
}) {
  return (
    <View style={styles.wrap}>
      {label ? <AppText variant="label">{label}</AppText> : null}
      <View style={styles.grid}>
        {POSITIONS.map((position) => {
          const active = position.value === value;
          const taken = exclude.includes(position.value) && !active;
          return (
            <Pressable
              key={position.value}
              accessibilityRole="button"
              accessibilityState={{ selected: active, disabled: taken }}
              onPress={() => onChange(position.value)}
              style={({ pressed }) => [
                styles.card,
                active && styles.cardActive,
                taken && styles.cardTaken,
                pressed && { opacity: 0.8 },
              ]}>
              <View style={styles.cardTop}>
                <AppText variant="mono" color={active ? colors.purpleBright : colors.textMuted}>
                  {position.short}
                </AppText>
                {active ? <Ionicons name="checkmark-circle" size={16} color={colors.purpleBright} /> : null}
              </View>
              <AppText variant="bodyStrong" color={active ? colors.text : colors.textSecondary}>
                {position.label}
              </AppText>
              <AppText variant="caption" numberOfLines={1}>
                {position.description}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.sm,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  card: {
    flexGrow: 1,
    flexBasis: '45%',
    gap: 3,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceAlt,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  cardActive: {
    backgroundColor: colors.purpleSoft,
    borderColor: colors.purpleLine,
  },
  cardTaken: {
    opacity: 0.45,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
