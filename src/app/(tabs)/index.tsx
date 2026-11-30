import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { MmrCard } from '@/components/home/MmrCard';
import { HistoryRow, SessionRow } from '@/components/training/SessionRow';
import {
  AppText,
  Avatar,
  Card,
  GhostButton,
  ListRow,
  PrimaryButton,
  ProgressBar,
  Reveal,
  Screen,
  SectionHeader,
} from '@/components/ui';
import { colors, radius, spacing } from '@/theme/tokens';
import { formatWinrate } from '@/domain/analytics';
import { useApp } from '@/state/AppProvider';
import { formatDuration, greeting, longDate } from '@/utils/date';

export default function HomeScreen() {
  const router = useRouter();
  const { data, actions } = useApp();
  const profile = data.profile;

  if (!profile) return null;

  const startMmr = data.progress[0]?.mmr ?? profile.currentMmr;
  const tasks = data.todayPlan.filter((session) => session.type !== 'break');
  const tasksDone = tasks.filter((session) => session.status === 'completed').length;
  const totalMinutes = data.todayPlan.reduce((sum, session) => sum + session.plannedMinutes, 0);
  const completedMinutes = data.todayPlan
    .filter((session) => session.status === 'completed')
    .reduce((sum, session) => sum + session.actualMinutes, 0);
  const completedSessions = data.recentSessions.filter((session) => session.status === 'completed').slice(0, 3);
  const planEmpty = data.todayPlan.length === 0;

  const startTraining = async () => {
    if (planEmpty) {
      await actions.forceTodayPlan();
    }
    router.navigate('/training');
  };

  return (
    <Screen>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <AppText variant="label">{greeting()}</AppText>
          <AppText variant="title" numberOfLines={1}>
            {profile.nickname}
          </AppText>
          <AppText variant="caption">{longDate()}</AppText>
        </View>
        <Avatar name={profile.nickname} size={56} progress={data.totals.matches > 0 ? tasksDone / Math.max(tasks.length, 1) : 0} />
      </View>

      <MmrCard profile={profile} startMmr={startMmr} onLogMatch={() => router.push('/log-match')} />

      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <AppText variant="label">Matches</AppText>
          <AppText variant="heading">{data.totals.matches}</AppText>
          <AppText variant="micro">logged</AppText>
        </View>
        <View style={styles.statCard}>
          <AppText variant="label">Winrate</AppText>
          <AppText variant="heading" color={data.totals.wins > 0 ? colors.green : colors.text}>
            {formatWinrate(data.totals.wins, data.totals.matches)}
          </AppText>
          <AppText variant="micro">
            {data.totals.matches > 0 ? `${data.totals.wins}W · ${data.totals.matches - data.totals.wins}L` : 'no games'}
          </AppText>
        </View>
        <View style={styles.statCard}>
          <AppText variant="label">Streak</AppText>
          <View style={styles.streakRow}>
            <Ionicons
              name="flame"
              size={18}
              color={data.streak > 0 ? colors.purpleBright : colors.textMuted}
            />
            <AppText variant="heading">{data.streak}</AppText>
          </View>
          <AppText variant="micro">{data.streak === 1 ? 'day' : 'days'}</AppText>
        </View>
      </View>

      <PrimaryButton
        label={planEmpty ? 'Build today’s plan' : 'Start training'}
        icon="play"
        iconPosition="left"
        onPress={startTraining}
      />

      <Reveal style={styles.section}>
        <SectionHeader
          title="Training lab"
          subtitle="Situational drills, purchases and drafts — scored and stored on this device"
          action={<GhostButton label="Dashboard" onPress={() => router.push('/training/dashboard')} />}
        />
        <Card>
          <ListRow
            title="Situation trainer"
            subtitle="Read the map, pick a line, defend your reasoning"
            icon="shield-outline"
            onPress={() => router.push('/training/situation')}
          />
          <ListRow
            title="Pro player mode"
            subtitle="Advanced and immortal-level scenarios"
            icon="trophy-outline"
            onPress={() => router.push('/training/pro')}
          />
          <ListRow
            title="Item builder"
            subtitle="Choose the next purchase and justify it"
            icon="cube-outline"
            onPress={() => router.push('/training/item-builder')}
          />
          <ListRow
            title="Draft trainer"
            subtitle="Counter picks and synergy for positions 3 and 4"
            icon="people-outline"
            onPress={() => router.push('/training/draft')}
          />
          <ListRow
            title="Error repetition"
            subtitle="Mistakes that are due for review"
            icon="repeat-outline"
            onPress={() => router.push('/training/repetition')}
          />
        </Card>
      </Reveal>

      <Reveal style={styles.section}>
        <SectionHeader
          title="Today’s plan"
          subtitle={
            planEmpty
              ? data.isRestDay
                ? 'Rest day — no blocks scheduled'
                : 'No blocks scheduled yet'
              : `${tasksDone}/${tasks.length} tasks · ${formatDuration(completedMinutes)} of ${formatDuration(totalMinutes)}`
          }
          action={<GhostButton label="Schedule" onPress={() => router.push('/schedule')} />}
        />

        {tasks.length > 0 ? (
          <View style={styles.progressRow}>
            <ProgressBar value={tasks.length ? tasksDone / tasks.length : 0} height={5} />
            <AppText variant="micro">{tasks.length ? Math.round((tasksDone / tasks.length) * 100) : 0}%</AppText>
          </View>
        ) : null}

        <Card padded style={styles.planCard}>
          {planEmpty ? (
            <View style={styles.emptyState}>
              <Ionicons name="moon-outline" size={22} color={colors.purpleBright} />
              <AppText variant="body" style={{ textAlign: 'center' }}>
                {data.isRestDay
                  ? 'Today is a rest day. Recovery is part of the program — or start a session anyway.'
                  : 'Your schedule is empty. Add training blocks to build today’s plan.'}
              </AppText>
              <GhostButton
                label={data.isRestDay ? 'Train anyway' : 'Open schedule'}
                onPress={() => (data.isRestDay ? startTraining() : router.push('/schedule'))}
              />
            </View>
          ) : (
            <View style={styles.sessionList}>
              {data.todayPlan.map((session) => (
                <SessionRow
                  key={session.id}
                  session={session}
                  onToggle={(completed) => actions.setSessionStatus(session.id, completed)}
                />
              ))}
            </View>
          )}
        </Card>
      </Reveal>

      <Reveal delay={60} style={styles.section}>
        <SectionHeader
          title="Recent training"
          subtitle={
            data.totals.sessionsCompleted > 0
              ? `${data.totals.sessionsCompleted} sessions · ${formatDuration(data.totals.trainingMinutes)} total`
              : 'Nothing logged yet'
          }
          action={<GhostButton label="Progress" onPress={() => router.push('/progress')} />}
        />
        <Card>
          {completedSessions.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="barbell-outline" size={22} color={colors.textMuted} />
              <AppText variant="body" style={{ textAlign: 'center' }}>
                Complete a training block and it will show up here.
              </AppText>
            </View>
          ) : (
            <View>
              {completedSessions.map((session) => (
                <HistoryRow key={session.id} session={session} />
              ))}
            </View>
          )}
        </Card>
      </Reveal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  headerText: {
    flex: 1,
    gap: 2,
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  statCard: {
    flex: 1,
    gap: 2,
    padding: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  streakRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  section: {
    gap: spacing.md,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  planCard: {
    gap: spacing.sm,
  },
  sessionList: {
    gap: spacing.sm,
  },
  emptyState: {
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
});
