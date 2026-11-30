import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import {
  AppText,
  BarChart,
  Card,
  Chip,
  GhostButton,
  LineChart,
  PageHeader,
  ProgressBar,
  ProgressRing,
  Screen,
  SectionHeader,
} from '@/components/ui';
import { colors, spacing } from '@/theme/tokens';
import { formatWinrate, mmrProgress, mmrRemaining, playerLevel } from '@/domain/analytics';
import { useApp } from '@/state/AppProvider';
import { dateRange, formatDuration, shortDate } from '@/utils/date';

export default function ProgressScreen() {
  const router = useRouter();
  const { data } = useApp();
  const profile = data.profile;

  if (!profile) return null;

  const level = playerLevel(data.totals.sessionsCompleted, data.totals.matches);
  const levelProgress = level.xpToNext > 0 ? 1 - level.xpToNext / (level.level * 300) : 1;
  const startMmr = data.progress[0]?.mmr ?? profile.currentMmr;
  const goalProgress = profile.currentMmr >= profile.targetMmr
    ? 1
    : mmrProgress(profile.currentMmr, Math.min(startMmr, profile.currentMmr), profile.targetMmr);

  const mmrSeries = data.progress.map((row) => ({ label: shortDate(row.date), value: row.mmr }));

  const days = dateRange(data.today, 14);
  const last14 = days.map((date) => {
    const row = data.statistics.find((item) => item.date === date);
    return {
      label: shortDate(date).split(' ')[1] ?? date,
      value: row?.minutesTrained ?? 0,
    };
  });

  const todayProgress = data.progress.find((row) => row.date === data.today);
  const strengths = todayProgress?.strengths ?? [];
  const weaknesses = todayProgress?.weaknesses ?? [];
  const recentDays = [...data.statistics].reverse().slice(0, 7);

  return (
    <Screen
      header={
        <PageHeader
          title="Progress"
          subtitle="Everything saved on this device"
          right={<GhostButton label="Focus" onPress={() => router.push('/focus-areas')} />}
        />
      }>
      <Card tone="purple" style={styles.levelCard}>
        <ProgressRing progress={levelProgress} size={92} strokeWidth={8}>
          <View style={{ alignItems: 'center' }}>
            <AppText variant="heading">{level.level}</AppText>
            <AppText variant="micro">level</AppText>
          </View>
        </ProgressRing>
        <View style={{ flex: 1, gap: 6 }}>
          <AppText variant="label">Player level</AppText>
          <AppText variant="heading">{level.xp.toLocaleString('en-US')} XP</AppText>
          <ProgressBar value={levelProgress} height={5} />
          <AppText variant="caption">{level.xpToNext} XP to level {level.level + 1}</AppText>
        </View>
      </Card>

      <Card style={{ gap: spacing.md }}>
        <SectionHeader
          title="MMR goal"
          subtitle={`${profile.currentMmr.toLocaleString('en-US')} of ${profile.targetMmr.toLocaleString('en-US')}`}
        />
        <ProgressBar value={goalProgress} height={8} />
        <View style={styles.rowBetween}>
          <AppText variant="caption">
            {mmrRemaining(profile.currentMmr, profile.targetMmr) === 0
              ? 'Goal reached'
              : `${mmrRemaining(profile.currentMmr, profile.targetMmr).toLocaleString('en-US')} MMR remaining`}
          </AppText>
          <AppText variant="caption" color={colors.purpleBright}>
            {Math.round(goalProgress * 100)}%
          </AppText>
        </View>
        <LineChart data={mmrSeries} height={140} />
      </Card>

      <View style={styles.grid}>
        <View style={styles.tile}>
          <Ionicons name="barbell-outline" size={15} color={colors.purpleBright} />
          <AppText variant="heading">{data.totals.sessionsCompleted}</AppText>
          <AppText variant="micro">sessions</AppText>
        </View>
        <View style={styles.tile}>
          <Ionicons name="checkmark-done-outline" size={15} color={colors.green} />
          <AppText variant="heading">{data.totals.tasksCompleted}</AppText>
          <AppText variant="micro">tasks done</AppText>
        </View>
        <View style={styles.tile}>
          <Ionicons name="fitness-outline" size={15} color={colors.green} />
          <AppText variant="heading">
            {data.statistics.reduce((sum, day) => sum + day.exercisesCompleted, 0)}
          </AppText>
          <AppText variant="micro">exercises</AppText>
        </View>
        <View style={styles.tile}>
          <Ionicons name="flame-outline" size={15} color={colors.red} />
          <AppText variant="heading">{data.streak}</AppText>
          <AppText variant="micro">day streak</AppText>
        </View>
        <View style={styles.tile}>
          <Ionicons name="time-outline" size={15} color={colors.gold} />
          <AppText variant="heading">{formatDuration(data.totals.trainingMinutes)}</AppText>
          <AppText variant="micro">trained</AppText>
        </View>
        <View style={styles.tile}>
          <Ionicons name="trophy-outline" size={15} color={colors.gold} />
          <AppText variant="heading">{data.totals.matches}</AppText>
          <AppText variant="micro">{formatWinrate(data.totals.wins, data.totals.matches)} WR</AppText>
        </View>
        <View style={styles.tile}>
          <Ionicons name="layers-outline" size={15} color={colors.purpleBright} />
          <AppText variant="heading">{data.heroes.length}</AppText>
          <AppText variant="micro">heroes</AppText>
        </View>
      </View>

      <Card style={{ gap: spacing.md }}>
        <SectionHeader title="Consistency" subtitle="Training minutes · last 14 days" />
        <BarChart data={last14} height={100} highlightLast={false} />
      </Card>

      <SectionHeader
        title="Focus areas"
        subtitle="Your own notes about strengths and leaks"
        action={<GhostButton label="Edit" onPress={() => router.push('/focus-areas')} />}
      />
      <Card style={{ gap: spacing.md }}>
        <View style={styles.focusBlock}>
          <AppText variant="label">Strengths</AppText>
          {strengths.length > 0 ? (
            <View style={styles.chips}>
              {strengths.map((item) => (
                <Chip key={item} label={item} selected />
              ))}
            </View>
          ) : (
            <AppText variant="caption">Not filled in yet.</AppText>
          )}
        </View>
        <View style={styles.focusBlock}>
          <AppText variant="label">Weak points</AppText>
          {weaknesses.length > 0 ? (
            <View style={styles.chips}>
              {weaknesses.map((item) => (
                <Chip key={item} label={item} />
              ))}
            </View>
          ) : (
            <AppText variant="caption">Not filled in yet.</AppText>
          )}
        </View>
      </Card>

      <SectionHeader title="Daily log" subtitle="Aggregated from sessions and matches" />
      <Card style={{ gap: spacing.sm }}>
        {recentDays.length === 0 ? (
          <AppText variant="caption">No training days recorded yet.</AppText>
        ) : (
          recentDays.map((day) => (
            <View key={day.date} style={styles.logRow}>
              <AppText variant="body" style={{ flex: 1 }}>
                {shortDate(day.date)}
              </AppText>
              <AppText variant="micro">{day.sessionsCompleted} sessions</AppText>
              <AppText variant="micro">{formatDuration(day.minutesTrained)}</AppText>
              <AppText variant="micro">{day.tasksCompleted} tasks</AppText>
            </View>
          ))
        )}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  levelCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  tile: {
    flexGrow: 1,
    flexBasis: '30%',
    gap: 3,
    padding: spacing.md,
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  focusBlock: {
    gap: spacing.sm,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  logRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: 6,
  },
});
