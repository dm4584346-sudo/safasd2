import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { colors, radius, spacing } from '@/theme/tokens';
import { POSITION_SHORT, type HeroPoolEntry } from '@/domain/types';
import { formatWinrate } from '@/domain/analytics';

export function HeroTile({ hero, onPress }: { hero: HeroPoolEntry; onPress?: () => void }) {
  const winrateLabel = formatWinrate(hero.wins, hero.matches);
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.tile, pressed && { opacity: 0.8 }]}>
      <View style={[styles.art, { backgroundColor: `${hero.accentColor}26`, borderColor: `${hero.accentColor}66` }]}>
        <AppText style={[styles.initials, { color: hero.accentColor }]}>
          {hero.name
            .split(' ')
            .map((part) => part[0])
            .join('')
            .slice(0, 2)
            .toUpperCase()}
        </AppText>
        {hero.position ? (
          <View style={styles.positionBadge}>
            <AppText variant="micro" color={colors.text}>
              {POSITION_SHORT[hero.position]}
            </AppText>
          </View>
        ) : null}
      </View>
      <View style={styles.body}>
        <AppText variant="bodyStrong" numberOfLines={1}>
          {hero.name}
        </AppText>
        <View style={styles.metaRow}>
          <AppText variant="caption">
            {hero.matches > 0 ? `${hero.matches} G` : 'No games'}
          </AppText>
          <AppText variant="caption" color={hero.matches > 0 ? colors.textSecondary : colors.textMuted}>
            {winrateLabel}
          </AppText>
        </View>
        <View style={styles.mastery}>
          {[1, 2, 3, 4, 5].map((level) => (
            <View
              key={level}
              style={[
                styles.masteryDot,
                {
                  backgroundColor: level <= hero.masteryLevel ? colors.purpleBright : colors.surfaceHigh,
                },
              ]}
            />
          ))}
        </View>
      </View>
      {onPress ? (
        <View style={styles.chevron}>
          <Ionicons name="chevron-forward" size={14} color={colors.textMuted} />
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    flexGrow: 1,
    flexBasis: '47%',
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    alignItems: 'center',
  },
  art: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
  initials: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  positionBadge: {
    position: 'absolute',
    bottom: -4,
    right: -4,
    backgroundColor: colors.surfaceHigh,
    borderRadius: 8,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  body: {
    flex: 1,
    gap: 2,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  mastery: {
    flexDirection: 'row',
    gap: 3,
    marginTop: 3,
  },
  masteryDot: {
    height: 3,
    flex: 1,
    borderRadius: 2,
  },
  chevron: {
    justifyContent: 'center',
  },
});
