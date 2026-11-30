import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { HistoryRow, SessionRow } from '@/components/training/SessionRow';
import {
  AppText,
  BarChart,
  Card,
  EmptyState,
  GhostButton,
  IconButton,
  PrimaryButton,
  ProgressRing,
  Screen,
  SecondaryButton,
  SectionHeader,
} from '@/components/ui';
import { colors, spacing } from '@/theme/tokens';
import { useApp } from '@/state/AppProvider';
import { dateRange, formatDuration, longDate, shortDate } from '@/utils/date';

export default function TrainingScreen() {
  const router = useRouter();
  const { data, actions } = useApp();

  const todayPlan = data.todayPlan;
  const stats = data.statistics;
  const plannedMinutes = todayPlan.reduce((sum, session) => sum + session.plannedMinutes, 0);
  const completedMinutes = todayPlan
    .filter((session) => session.status === 'completed')
    .reduce((sum, session) => sum + session.actualMinutes, 0);
  const tasks = todayPlan.filter((session) => session.type !== 'break');
  const tasksDone = tasks.filter((session) => session.status === 'completed').length;

  const week = dateRange(data.today, 7).map((date) => {
    const row = stats.find((item) => item.date === date);
    return {
      label: shortDate(date).split(' ')[1] ?? date,
      value: row?.minutesTrained ?? 0,
    };
  });

  const weekMinutes = week.reduce((sum, day) => sum + day.value, 0);
  const completedSessions = data.recentSessions.filter((session) => session.status === 'completed').slice(0, 6);

  return (
    <Screen
      header={
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <AppText variant="label">Training</AppText>
            <AppText variant="title">Session room</AppText>
            <AppText variant="caption">{longDate()}</AppText>
          </View>
          <IconButton icon="calendar-outline" onPress={() => router.push('/schedule')} />
        </View>
      }>
      <Card tone="purple" style={styles.summary}>
        <ProgressRing
          progress={plannedMinutes > 0 ? Math.min(1, completedMinutes / plannedMinutes) : 0}
          size={104}
          strokeWidth={9}>
          <View style={{ alignItems: 'center' }}>
            <AppText variant="heading">{Math.round((plannedMinutes ? completedMinutes / plannedMinutes : 0) * 100)}%</AppText>
            <AppText variant="micro">done today</AppText>
          </View>
        </ProgressRing>
        <View style={styles.summaryText}>
          <AppText variant="label">Today’s workload</AppText>
          <AppText variant="heading">{formatDuration(plannedMinutes)}</AppText>
          <AppText variant="caption">
            {formatDuration(completedMinutes)} completed · {tasksDone}/{tasks.length} tasks
          </AppText>
          <AppText variant="caption" color={data.streak > 0 ? colors.purpleBright : colors.textMuted}>
            {data.streak > 0 ? `${data.streak}-day training streak` : 'Complete a block to start a streak'}
          </AppText>
        </View>
      </Card>

      {todayPlan.length === 0 ? (
        <Card>
          <EmptyState
            icon="moon-outline"
            title={data.isRestDay ? 'Rest day' : 'No plan for today'}
            description={
              data.isRestDay
                ? 'Scheduled recovery. Sleep and review are part of the program.'
                : 'Create training blocks in the schedule to generate today’s plan.'
            }
            action={
              <SecondaryButton
                label={data.isRestDay ? 'Train anyway' : 'Open schedule'}
                icon={data.isRestDay ? 'flash-outline' : 'calendar-outline'}
                onPress={() => (data.isRestDay ? actions.forceTodayPlan() : router.push('/schedule'))}
              />
            }
          />
        </Card>
      ) : (
        <View style={styles.section}>
          <SectionHeader
            title="Blocks"
            subtitle="Tap the circle to mark a block complete"
            action={<GhostButton label="Edit plan" onPress={() => router.push('/schedule')} />}
          />
          <View style={styles.sessionList}>
            {todayPlan.map((session) => (
              <SessionRow
                key={session.id}
                session={session}
                onToggle={(completed) => actions.setSessionStatus(session.id, completed)}
              />
            ))}
          </View>
        </View>
      )}

      <SecondaryButton
        label="Log a ranked match"
        icon="trophy-outline"
        onPress={() => router.push('/log-match')}
      />

      <View style={styles.section}>
        <SectionHeader
          title="Last 7 days"
          subtitle={`${formatDuration(weekMinutes)} trained`}
        />
        <Card>
          <BarChart data={week} height={110} suffix="minutes per day" />
        </Card>
      </View>

      <View style={styles.section}>
        <SectionHeader title="Recently completed" subtitle="Latest finished blocks" />
        <Card>
          {completedSessions.length === 0 ? (
            <View style={styles.inlineEmpty}>
              <Ionicons name="barbell-outline" size={18} color={colors.textMuted} />
              <AppText variant="caption">No completed blocks yet.</AppText>
            </View>
          ) : (
            completedSessions.map((session) => <HistoryRow key={session.id} session={session} />)
          )}
        </Card>
      </View>

      <PrimaryButton
        label="Open progress report"
        icon="stats-chart-outline"
        iconPosition="left"
        onPress={() => router.push('/progress')}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  summaryText: {
    flex: 1,
    gap: 4,
  },
  section: {
    gap: spacing.md,
  },
  sessionList: {
    gap: spacing.sm,
  },
  inlineEmpty: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
});
