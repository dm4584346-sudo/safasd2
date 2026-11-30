import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  AppText,
  Badge,
  BarChart,
  Card,
  EmptyState,
  GhostButton,
  LineChart,
  PageHeader,
  PrimaryButton,
  ProgressBar,
  Screen,
  SectionHeader,
} from '@/components/ui';
import { getDatabase } from '@/db';
import { trainingRepository } from '@/db/repositories';
import type { DrillModule, TrainingDashboard } from '@/domain/training';
import { DRILL_MODULE_LABELS, SKILL_CATEGORY_META } from '@/domain/training';
import { recommendNext } from '@/features/coach/analysis';
import { colors, radius, spacing } from '@/theme/tokens';

const MODULE_ROUTES: Record<DrillModule, string> = {
  situation: '/training/situation',
  pro: '/training/pro',
  item: '/training/item-builder',
  draft: '/training/draft',
  review: '/training/repetition',
};

function shortDay(value: string): string {
  const [, month, day] = value.split('-');
  return `${Number(day)}.${month}`;
}

export default function TrainingDashboardScreen() {
  const router = useRouter();
  const [dashboard, setDashboard] = useState<TrainingDashboard | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    try {
      const { exec } = await getDatabase();
      const next = await trainingRepository.dashboard(exec);
      setDashboard(next);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (!dashboard) {
    return (
      <Screen header={<PageHeader title="Training dashboard" subtitle="Reading local history" />}>
        <Card tone="alt">
          <AppText variant="caption">
            {failed
              ? 'Could not read the training history on this device.'
              : 'Aggregating your answers from this device…'}
          </AppText>
          {failed ? <GhostButton label="Try again" onPress={load} /> : null}
        </Card>
      </Screen>
    );
  }

  if (dashboard.totalAttempts === 0) {
    return (
      <Screen header={<PageHeader title="Training dashboard" subtitle="No answers yet" />}>
        <EmptyState
          icon="stats-chart-outline"
          title="Your training history starts here"
          description="Nothing here is generated or simulated. Every number below comes from answers you record in the trainers."
          action={
            <PrimaryButton
              label="Open Situation Trainer"
              onPress={() => router.push('/training/situation')}
            />
          }
        />
      </Screen>
    );
  }

  const recommendation = recommendNext(dashboard);
  const answered = Math.round(dashboard.accuracy * 100);
  const weekSeries = dashboard.week.map((point) => ({
    label: shortDay(point.date),
    value: point.attempts > 0 ? point.avgScore : 0,
  }));
  const weekActive = dashboard.week.filter((point) => point.attempts > 0).length;
  const monthBars = dashboard.month.map((point) => ({
    label: point.label.split(' ')[0],
    value: point.attempts,
  }));
  const minuteSeries = dashboard.week.map((point) => ({
    label: shortDay(point.date),
    value: point.minutes,
  }));

  return (
    <Screen
      header={
        <PageHeader
          title="Training dashboard"
          subtitle={`${dashboard.totalAttempts} answers recorded on this device`}
          right={<GhostButton label="Refresh" onPress={load} />}
        />
      }>
      <View style={styles.grid}>
        <View style={styles.tile}>
          <Ionicons name="star-outline" size={15} color={colors.gold} />
          <AppText variant="heading">{dashboard.avgScore.toFixed(1)}</AppText>
          <AppText variant="micro">avg score /10</AppText>
        </View>
        <View style={styles.tile}>
          <Ionicons name="checkmark-circle-outline" size={15} color={colors.green} />
          <AppText variant="heading">{answered}%</AppText>
          <AppText variant="micro">answers 7 or better</AppText>
        </View>
        <View style={styles.tile}>
          <Ionicons name="time-outline" size={15} color={colors.purpleBright} />
          <AppText variant="heading">{dashboard.totalMinutes}</AppText>
          <AppText variant="micro">training minutes</AppText>
        </View>
        <View style={styles.tile}>
          <Ionicons name="repeat-outline" size={15} color={colors.red} />
          <AppText variant="heading">{dashboard.mistakes.open}</AppText>
          <AppText variant="micro">open mistakes</AppText>
        </View>
      </View>

      <Card tone="purple" style={styles.rec}>
        <View style={styles.recTop}>
          <Badge label="Next" tone="purple" />
          <AppText variant="micro">{DRILL_MODULE_LABELS[recommendation.module]}</AppText>
        </View>
        <AppText variant="heading">{recommendation.title}</AppText>
        <AppText variant="body" color={colors.textSecondary}>
          {recommendation.reason}
        </AppText>
        <PrimaryButton
          label="Start recommended training"
          onPress={() => router.push(MODULE_ROUTES[recommendation.module] as never)}
        />
      </Card>

      <Card style={{ gap: spacing.sm }}>
        <SectionHeader
          title="Last 7 days"
          subtitle={`${weekActive} day${weekActive === 1 ? '' : 's'} with training · average score per day`}
        />
        <LineChart data={weekSeries} height={130} minPoints={2} />
        <AppText variant="label">Minutes trained per day</AppText>
        <BarChart data={minuteSeries} height={90} suffix="m" />
      </Card>

      <Card style={{ gap: spacing.sm }}>
        <SectionHeader title="Last 4 weeks" subtitle="Attempts per week" />
        <BarChart data={monthBars} height={110} highlightLast={false} />
      </Card>

      <SectionHeader title="Categories" subtitle="Sorted by your average score" />
      <Card style={{ gap: spacing.md }}>
        {[...dashboard.categories]
          .sort((a, b) => b.avgScore - a.avgScore)
          .map((row) => {
            const meta = SKILL_CATEGORY_META[row.category];
            return (
              <View key={row.category} style={styles.categoryRow}>
                <View style={styles.categoryHead}>
                  <AppText variant="bodyStrong" color={meta.accent}>
                    {meta.label}
                  </AppText>
                  <AppText variant="micro">
                    {row.attempts} answer{row.attempts === 1 ? '' : 's'} · avg{' '}
                    {row.avgScore.toFixed(1)}
                  </AppText>
                </View>
                <ProgressBar value={row.avgScore / 10} height={5} color={meta.accent} />
              </View>
            );
          })}
        {dashboard.strongest && dashboard.weakest && dashboard.strongest.category !== dashboard.weakest.category ? (
          <AppText variant="caption">
            Strongest: {SKILL_CATEGORY_META[dashboard.strongest.category].label}. Weakest:{' '}
            {SKILL_CATEGORY_META[dashboard.weakest.category].label}. The recommendation above follows
            the weakest category when nothing is overdue.
          </AppText>
        ) : null}
      </Card>

      <SectionHeader title="Modules" subtitle="Where the answers came from" />
      <View style={styles.moduleList}>
        {dashboard.modules.map((row) => (
          <View key={row.module} style={styles.moduleRow}>
            <AppText variant="bodyStrong">{DRILL_MODULE_LABELS[row.module]}</AppText>
            <AppText variant="micro">
              {row.attempts} · avg {row.avgScore.toFixed(1)}
            </AppText>
          </View>
        ))}
      </View>

      <SectionHeader title="Mistakes" subtitle="Error repetition system" />
      <View style={styles.grid}>
        <View style={styles.tile}>
          <AppText variant="heading">{dashboard.mistakes.fixed}</AppText>
          <AppText variant="micro">fixed</AppText>
        </View>
        <View style={styles.tile}>
          <AppText variant="heading">{dashboard.mistakes.repeated}</AppText>
          <AppText variant="micro">repeated</AppText>
        </View>
        <View style={styles.tile}>
          <AppText variant="heading">{dashboard.mistakes.due}</AppText>
          <AppText variant="micro">due now</AppText>
        </View>
        <View style={styles.tile}>
          <AppText variant="heading">{dashboard.mistakes.open}</AppText>
          <AppText variant="micro">in queue</AppText>
        </View>
      </View>
      <AppText variant="caption">
        Fixed counts mistakes that reached mastery, repeated counts the same lesson missed again.
        Both come from your own answers.
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  tile: {
    flexGrow: 1,
    flexBasis: '46%',
    minWidth: 140,
    padding: spacing.base,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    gap: 4,
  },
  rec: {
    gap: spacing.md,
  },
  recTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  categoryRow: {
    gap: 6,
  },
  categoryHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  moduleList: {
    gap: spacing.sm,
  },
  moduleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
});
