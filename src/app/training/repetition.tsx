import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { DrillRunner } from '@/components/training/DrillRunner';
import {
  AppText,
  Badge,
  Card,
  EmptyState,
  PageHeader,
  PrimaryButton,
  Screen,
  SecondaryButton,
  SectionHeader,
} from '@/components/ui';
import { getDatabase } from '@/db';
import { repetitionRepository, trainingRepository } from '@/db/repositories';
import type { MistakeItem } from '@/domain/training';
import { DRILL_MODULE_LABELS, SKILL_CATEGORY_META } from '@/domain/training';
import { variantForFamily } from '@/features/coach/engine';
import type { SituationDrill } from '@/features/coach/types';
import { colors, radius, spacing } from '@/theme/tokens';

const dueLabel = (value: string) => value.slice(0, 16);

type Loaded = {
  due: MistakeItem[];
  open: MistakeItem[];
  queue: SituationDrill[];
  attempted: string[];
};

export default function RepetitionScreen() {
  const router = useRouter();
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [session, setSession] = useState<SituationDrill[] | null>(null);

  const load = useCallback(async () => {
    const { exec } = await getDatabase();
    const [due, open, attempted] = await Promise.all([
      repetitionRepository.listDue(exec, undefined, 8),
      repetitionRepository.listOpen(exec, 30),
      trainingRepository.attemptedDrillIds(exec),
    ]);
    const queue: SituationDrill[] = [];
    for (const mistake of due) {
      if (mistake.module !== 'situation' && mistake.module !== 'review') continue;
      const drill = variantForFamily(mistake.familyId, attempted);
      if (drill && !queue.some((item) => item.id === drill.id)) queue.push(drill);
    }
    setLoaded({ due, open, queue, attempted });
  }, []);

  useEffect(() => {
    load().catch(() => setLoaded({ due: [], open: [], queue: [], attempted: [] }));
  }, [load, session]);

  if (session && session.length > 0) {
    return (
      <Screen
        header={
          <PageHeader
            title="Error repetition"
            subtitle={`${session.length} variant${session.length === 1 ? '' : 's'} of past mistakes`}
          />
        }>
        <DrillRunner queue={session} module="review" />
        <SecondaryButton label="Back to queue" onPress={() => setSession(null)} />
      </Screen>
    );
  }

  if (!loaded) {
    return (
      <Screen header={<PageHeader title="Error repetition" subtitle="Loading queue" />}>
        <Card tone="alt">
          <AppText variant="caption">Reading the repetition queue from this device…</AppText>
        </Card>
      </Screen>
    );
  }

  const itemMistakes = loaded.open.filter(
    (mistake) => mistake.module === 'item' || mistake.module === 'draft',
  );

  return (
    <Screen
      header={
        <PageHeader
          title="Error repetition"
          subtitle={`${loaded.open.length} open · ${loaded.due.length} due now`}
        />
      }>
      <Card tone="purple" style={styles.hero}>
        <AppText variant="label">How this works</AppText>
        <AppText variant="body">
          A wrong answer enters the queue with the lesson it belongs to, not just the hero. The
          system brings it back after 4 hours, then 1, 3, 7 and 16 days. A clean answer on a
          sibling variant pushes it further out; four strong reviews retire it.
        </AppText>
        <AppText variant="caption">
          Repeated misses come back sooner and the coach keeps pointing at the same category until
          your answers change.
        </AppText>
      </Card>

      {loaded.due.length === 0 ? (
        <EmptyState
          icon="checkmark-done-outline"
          title="Nothing due right now"
          description={
            loaded.open.length > 0
              ? 'The next review window opens later. You can still work through the open lessons below.'
              : 'Answer scenarios in the trainers. Mistakes you make will appear here with a review schedule.'
          }
        />
      ) : loaded.queue.length > 0 ? (
        <Card style={styles.startCard}>
          <View style={styles.startTop}>
            <Badge label="Due now" tone="red" />
            <AppText variant="micro">{loaded.queue.length} ready</AppText>
          </View>
          <AppText variant="heading">Same lesson, new context</AppText>
          <AppText variant="body" color={colors.textSecondary}>
            These are variants of situations you got wrong. The scenario differs, the decision
            pattern is the same. Scoring 7 or more keeps the mistake on its review ladder instead
            of resetting it.
          </AppText>
          <PrimaryButton label="Start review session" onPress={() => setSession(loaded.queue)} />
        </Card>
      ) : null}

      {itemMistakes.length > 0 ? (
        <>
          <SectionHeader
            title="Open purchase and draft mistakes"
            subtitle="These are practised in their own trainers"
          />
          <View style={styles.list}>
            {itemMistakes.map((mistake) => (
              <View key={mistake.id} style={styles.row}>
                <View style={styles.rowIcon}>
                  <Ionicons
                    name={mistake.module === 'item' ? 'cube-outline' : 'people-outline'}
                    size={16}
                    color={SKILL_CATEGORY_META[mistake.category].accent}
                  />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <AppText variant="bodyStrong">
                    {DRILL_MODULE_LABELS[mistake.module]} · {SKILL_CATEGORY_META[mistake.category].label}
                  </AppText>
                  <AppText variant="micro">
                    Best {mistake.bestScore}/10 · {mistake.lapses} miss
                    {mistake.lapses === 1 ? '' : 'es'} · status {mistake.status}
                  </AppText>
                  <AppText variant="micro">Due {dueLabel(mistake.dueAt)}</AppText>
                </View>
                <SecondaryButton
                  label="Train"
                  fullWidth={false}
                  onPress={() =>
                    router.push(mistake.module === 'item' ? '/training/item-builder' : '/training/draft')
                  }
                />
              </View>
            ))}
          </View>
          <Card tone="alt">
            <AppText variant="caption">
              Scoring 7 or more on a purchase or draft from the same family closes the mistake. The
              trainer records the family automatically, so there is no separate button to press.
            </AppText>
          </Card>
        </>
      ) : null}

      {loaded.open.length > 0 ? (
        <>
          <SectionHeader title="Full queue" subtitle="Everything not yet retired" />
          <View style={styles.list}>
            {loaded.open.map((mistake) => (
              <View key={`all-${mistake.id}`} style={styles.row}>
                <View style={styles.rowIcon}>
                  <Ionicons name="repeat-outline" size={16} color={colors.purpleBright} />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <AppText variant="bodyStrong">{SKILL_CATEGORY_META[mistake.category].label}</AppText>
                  <AppText variant="micro">
                    {DRILL_MODULE_LABELS[mistake.module]} · family {mistake.familyId}
                  </AppText>
                  <AppText variant="micro">
                    Due {dueLabel(mistake.dueAt)} · interval {mistake.intervalDays}d · ease{' '}
                    {mistake.ease.toFixed(2)}
                  </AppText>
                </View>
                <Badge
                  label={mistake.status}
                  tone={mistake.status === 'learning' ? 'red' : 'purple'}
                />
              </View>
            ))}
          </View>
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    gap: spacing.sm,
  },
  startCard: {
    gap: spacing.md,
  },
  startTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  list: {
    gap: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.md,
    alignItems: 'center',
    padding: spacing.base,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  rowIcon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
