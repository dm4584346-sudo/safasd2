import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { HeroTile } from '@/components/profile/HeroTile';
import {
  AppText,
  Avatar,
  Card,
  Divider,
  GhostButton,
  ListRow,
  Screen,
  SectionHeader,
} from '@/components/ui';
import { colors, radius, spacing } from '@/theme/tokens';
import { formatWinrate, playerLevel } from '@/domain/analytics';
import { HERO_CATALOG } from '@/domain/heroes';
import { POSITIONS, POSITION_LABELS, type HeroPoolEntry } from '@/domain/types';
import { useApp } from '@/state/AppProvider';
import { formatDuration } from '@/utils/date';

export default function ProfileScreen() {
  const router = useRouter();
  const { data } = useApp();
  const profile = data.profile;

  if (!profile) return null;

  const level = playerLevel(data.totals.sessionsCompleted, data.totals.matches);

  const groups = POSITIONS.map((position) => ({
    position,
    heroes: data.heroes.filter((hero) => hero.position === position.value),
  }));
  const unassigned = data.heroes.filter((hero) => hero.position === null);

  const openHero = (hero: HeroPoolEntry) => router.push({ pathname: '/hero/[slug]', params: { slug: hero.slug } });

  const catalogSize = HERO_CATALOG.length;

  return (
    <Screen>
      <View style={styles.header}>
        <Avatar name={profile.nickname} size={72} progress={Math.min(1, (level.xp % 600) / 600)} />
        <View style={styles.headerText}>
          <AppText variant="label">Player profile</AppText>
          <AppText variant="title" numberOfLines={1}>
            {profile.nickname}
          </AppText>
          <AppText variant="caption">
            {POSITION_LABELS[profile.primaryPosition]} · {POSITION_LABELS[profile.secondaryPosition]}
          </AppText>
        </View>
      </View>

      <Card tone="purple" style={styles.playerCard}>
        <View style={styles.playerRow}>
          <View>
            <AppText variant="label">Current mmr</AppText>
            <AppText variant="display" style={styles.mmr}>
              {profile.currentMmr.toLocaleString('en-US')}
            </AppText>
          </View>
          <View style={styles.targetBlock}>
            <AppText variant="label">Target</AppText>
            <AppText variant="heading" color={colors.purpleBright}>
              {profile.targetMmr.toLocaleString('en-US')}
            </AppText>
          </View>
          <View style={styles.targetBlock}>
            <AppText variant="label">Level</AppText>
            <AppText variant="heading">{level.level}</AppText>
          </View>
        </View>
        <Divider />
        <View style={styles.badgeRow}>
          <View style={styles.badge}>
            <AppText variant="micro">{profile.weeklyHours}h / week</AppText>
          </View>
          <View style={styles.badge}>
            <AppText variant="micro">{data.streak} day streak</AppText>
          </View>
          <View style={styles.badge}>
            <AppText variant="micro">
              {formatWinrate(data.totals.wins, data.totals.matches)} winrate
            </AppText>
          </View>
        </View>
        <AppText variant="caption">
          {`${level.xp.toLocaleString('en-US')} XP · ${level.xpToNext} XP to level ${level.level + 1}`}
        </AppText>
        <View style={styles.cardActions}>
          <GhostButton label="Edit profile" icon="create-outline" onPress={() => router.push('/profile-edit')} />
          <GhostButton label="Progress" icon="trending-up-outline" onPress={() => router.push('/progress')} />
        </View>
      </Card>

      <SectionHeader
        title="Hero pool"
        subtitle={`${data.heroes.length} heroes · ${catalogSize} available to add`}
        action={<GhostButton label="Add hero" icon="add" onPress={() => router.push('/hero-picker')} />}
      />

      {groups.map(({ position, heroes }) =>
        heroes.length > 0 ? (
          <View key={position.value} style={styles.group}>
            <View style={styles.groupHeader}>
              <AppText variant="micro" color={colors.purpleBright}>
                {position.short}
              </AppText>
              <AppText variant="bodyStrong">{position.label}</AppText>
              <AppText variant="micro">{heroes.length}</AppText>
            </View>
            <View style={styles.tiles}>
              {heroes.map((hero) => (
                <HeroTile key={hero.id} hero={hero} onPress={() => openHero(hero)} />
              ))}
            </View>
          </View>
        ) : null,
      )}

      {unassigned.length > 0 ? (
        <View style={styles.group}>
          <View style={styles.groupHeader}>
            <AppText variant="bodyStrong">Unassigned</AppText>
          </View>
          <View style={styles.tiles}>
            {unassigned.map((hero) => (
              <HeroTile key={hero.id} hero={hero} onPress={() => openHero(hero)} />
            ))}
          </View>
        </View>
      ) : null}

      {data.heroes.length === 0 ? (
        <Card>
          <AppText variant="body">Your hero pool is empty. Add the heroes you actually play.</AppText>
        </Card>
      ) : null}

      <SectionHeader title="Training setup" subtitle="Plan, recovery and focus" />
      <Card padded={false} style={styles.menu}>
        <ListRow
          title="Schedule & rest days"
          subtitle={`${data.schedule.length} blocks · ${data.settings.restDays.length} rest days`}
          icon="calendar-outline"
          onPress={() => router.push('/schedule')}
        />
        <ListRow
          title="Strong & weak points"
          subtitle="Used by the future coach for recommendations"
          icon="analytics-outline"
          onPress={() => router.push('/focus-areas')}
        />
        <ListRow
          title="Training progress"
          subtitle={`${data.totals.sessionsCompleted} sessions · ${formatDuration(data.totals.trainingMinutes)} trained`}
          icon="pulse-outline"
          onPress={() => router.push('/progress')}
        />
      </Card>

      <Card tone="alt" style={styles.about}>
        <View style={styles.aboutRow}>
          <Ionicons name="shield-checkmark-outline" size={16} color={colors.green} />
          <AppText variant="caption">All data stays on this device · no account required</AppText>
        </View>
        <View style={styles.aboutRow}>
          <Ionicons name="layers-outline" size={16} color={colors.purpleBright} />
          <AppText variant="caption">Dota Pro Lab · Phase 1 Foundation · v1.0.0</AppText>
        </View>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.base,
  },
  headerText: {
    flex: 1,
    gap: 2,
  },
  playerCard: {
    gap: spacing.md,
  },
  playerRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  mmr: {
    fontSize: 32,
  },
  targetBlock: {
    alignItems: 'flex-end',
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  badge: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceHigh,
  },
  cardActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  group: {
    gap: spacing.sm,
  },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  tiles: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  menu: {
    padding: spacing.sm,
    gap: 6,
  },
  about: {
    gap: spacing.sm,
  },
  aboutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
});
