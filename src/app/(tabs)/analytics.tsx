import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import {
  AppText,
  BarChart,
  Card,
  GhostButton,
  LineChart,
  PrimaryButton,
  ProgressBar,
  Screen,
  SectionHeader,
} from '@/components/ui';
import { colors, radius, spacing } from '@/theme/tokens';
import { formatWinrate } from '@/domain/analytics';
import { POSITION_SHORT } from '@/domain/types';
import { useApp } from '@/state/AppProvider';
import { dateRange, formatDuration, shortDate } from '@/utils/date';

export default function AnalyticsScreen() {
  const router = useRouter();
  const { data } = useApp();

  const progress = data.progress;
  const mmrSeries = progress.map((row) => ({ label: shortDate(row.date), value: row.mmr }));
  const days = dateRange(data.today, 7);
  const week = days.map((date) => {
    const row = data.statistics.find((item) => item.date === date);
    return {
      label: shortDate(date).split(' ')[1] ?? date,
      value: row?.minutesTrained ?? 0,
    };
  });
  const weekMinutes = week.reduce((sum, item) => sum + item.value, 0);
  const heroesWithGames = data.heroes
    .filter((hero) => hero.matches > 0)
    .sort((a, b) => b.wins / b.matches - a.wins / a.matches);

  return (
    <Screen>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <AppText variant="label">Analytics</AppText>
          <AppText variant="title">Performance data</AppText>
          <AppText variant="caption">Everything below is computed from your own logs</AppText>
        </View>
        <GhostButton label="Report" onPress={() => router.push('/progress')} />
      </View>

      <Card style={styles.card}>
        <SectionHeader
          title="MMR trend"
          subtitle={
            mmrSeries.length > 1
              ? `${mmrSeries[0].value} → ${mmrSeries[mmrSeries.length - 1].value}`
              : 'Snapshot recorded daily'
          }
        />
        <LineChart data={mmrSeries} height={150} />
      </Card>

      <Card style={styles.card}>
        <SectionHeader title="Training volume" subtitle={`${formatDuration(weekMinutes)} in the last 7 days`} />
        <BarChart data={week} height={110} suffix="minutes per day" />
      </Card>

      <View style={styles.metricRow}>
        <View style={styles.metric}>
          <AppText variant="label">Matches</AppText>
          <AppText variant="heading">{data.totals.matches}</AppText>
          <AppText variant="micro">{formatWinrate(data.totals.wins, data.totals.matches)} winrate</AppText>
        </View>
        <View style={styles.metric}>
          <AppText variant="label">Sessions</AppText>
          <AppText variant="heading">{data.totals.sessionsCompleted}</AppText>
          <AppText variant="micro">{formatDuration(data.totals.trainingMinutes)}</AppText>
        </View>
        <View style={styles.metric}>
          <AppText variant="label">Tasks</AppText>
          <AppText variant="heading">{data.totals.tasksCompleted}</AppText>
          <AppText variant="micro">completed</AppText>
        </View>
      </View>

      <SectionHeader
        title="Hero performance"
        subtitle={
          data.heroes.length === 0
            ? 'Add heroes to your pool'
            : heroesWithGames.length === 0
              ? 'Log matches to see per-hero numbers'
              : `${heroesWithGames.length} heroes with recorded games`
        }
      />

      {data.heroes.length === 0 ? (
        <Card>
          <AppText variant="body">Your hero pool is empty. Add heroes from your profile.</AppText>
          <PrimaryButton label="Add heroes" onPress={() => router.push('/hero-picker')} style={{ marginTop: 12 }} />
        </Card>
      ) : (
        <Card style={{ gap: spacing.md }}>
          {data.heroes.map((hero) => {
            const rate = hero.matches > 0 ? hero.wins / hero.matches : 0;
            return (
              <View key={hero.id} style={styles.heroRow}>
                <View style={[styles.heroDot, { backgroundColor: hero.accentColor }]} />
                <View style={{ flex: 1, gap: 4 }}>
                  <View style={styles.heroTop}>
                    <AppText variant="bodyStrong" numberOfLines={1}>
                      {hero.name}
                    </AppText>
                    <AppText variant="micro">
                      {hero.position ? POSITION_SHORT[hero.position] : '—'}
                    </AppText>
                  </View>
                  <ProgressBar value={rate} height={4} color={hero.accentColor} animated={false} />
                  <View style={styles.heroMeta}>
                    <AppText variant="micro">{hero.matches} games</AppText>
                    <AppText variant="micro" color={hero.matches > 0 ? colors.textSecondary : colors.textMuted}>
                      {hero.matches > 0 ? `${Math.round(rate * 100)}% WR` : 'no data'}
                    </AppText>
                  </View>
                </View>
              </View>
            );
          })}
        </Card>
      )}

      <Card tone="alt">
        <View style={styles.infoRow}>
          <Ionicons name="information-circle-outline" size={16} color={colors.purpleBright} />
          <AppText variant="caption" style={{ flex: 1 }}>
            Ranked sessions, replay reviews and drills will be scored automatically once the AI modules land in
            phase 2. No numbers here are estimated or simulated.
          </AppText>
        </View>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  card: {
    gap: spacing.md,
  },
  metricRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  metric: {
    flex: 1,
    gap: 2,
    padding: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  heroRow: {
    flexDirection: 'row',
    gap: spacing.md,
    alignItems: 'center',
  },
  heroDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  heroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  heroMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  infoRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'flex-start',
  },
});
