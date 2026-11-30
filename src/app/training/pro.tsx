import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { DrillRunner } from '@/components/training/DrillRunner';
import {
  AppText,
  Badge,
  Card,
  Chip,
  PageHeader,
  PrimaryButton,
  Screen,
  SecondaryButton,
} from '@/components/ui';
import type { Difficulty, SkillCategory } from '@/domain/training';
import { DIFFICULTIES, DIFFICULTY_META, SKILL_CATEGORIES, SKILL_CATEGORY_META } from '@/domain/training';
import { categoriesInPool, drillsFor, pickDrill } from '@/features/coach/engine';
import type { SituationDrill } from '@/features/coach/types';
import { colors, spacing } from '@/theme/tokens';

const SESSION_SIZE = 5;

export default function ProModeScreen() {
  const router = useRouter();
  const [difficulty, setDifficulty] = useState<Difficulty | 'all'>('all');
  const [category, setCategory] = useState<SkillCategory | null>(null);
  const [queue, setQueue] = useState<SituationDrill[] | null>(null);

  const categories = categoriesInPool('pro').filter((entry) =>
    drillsFor({ module: 'pro' }).some((drill) => drill.category === entry),
  );

  const pool = drillsFor({
    module: 'pro',
    category,
    difficulty: difficulty === 'all' ? null : difficulty,
  });

  const start = () => {
    const picked: SituationDrill[] = [];
    const usedFamilies: string[] = [];
    for (let index = 0; index < SESSION_SIZE; index += 1) {
      const drill = pickDrill({
        filter: { module: 'pro', category, difficulty: difficulty === 'all' ? null : difficulty },
        attemptedFamilyIds: usedFamilies,
      });
      if (!drill) break;
      picked.push(drill);
      usedFamilies.push(drill.familyId);
    }
    if (picked.length > 0) setQueue(picked);
  };

  if (queue) {
    return (
      <Screen header={<PageHeader title="Pro player mode" subtitle="Information-limited scenarios" />}>
        <DrillRunner
          queue={queue}
          module="pro"
          onExit={() => {
            setQueue(null);
            router.back();
          }}
        />
      </Screen>
    );
  }

  return (
    <Screen header={<PageHeader title="Pro player mode" subtitle="Harder reads, less information" />}>
      <Card style={styles.intro}>
        <View style={styles.badges}>
          <Badge label="Beginner" />
          <Badge label="Intermediate" />
          <Badge label="Advanced" tone="gold" />
          <Badge label="Immortal" tone="purple" />
        </View>
        <AppText variant="heading">Train the decisions that separate ranks</AppText>
        <AppText variant="body" color={colors.textSecondary}>
          Laning, map control, rotations, initiation, positioning, item timings, fights, playing ahead
          and behind, creating space, and deciding without full information.
        </AppText>
        <AppText variant="caption">
          Scenarios are training material, not a rank test. Passing them does not make anyone an
          Immortal player; they only show which decisions you currently explain well.
        </AppText>
      </Card>

      <Card style={styles.filters}>
        <AppText variant="label">Difficulty</AppText>
        <View style={styles.chips}>
          <Chip label="All" selected={difficulty === 'all'} onPress={() => setDifficulty('all')} />
          {DIFFICULTIES.filter((entry) => entry.value === 'advanced' || entry.value === 'immortal').map(
            (entry) => (
              <Chip
                key={entry.value}
                label={entry.label}
                selected={difficulty === entry.value}
                onPress={() => setDifficulty(entry.value)}
              />
            ),
          )}
        </View>
        <AppText variant="caption">
          {difficulty === 'all'
            ? 'Advanced and Immortal scenarios.'
            : DIFFICULTY_META[difficulty].description}
        </AppText>

        <AppText variant="label">Focus</AppText>
        <View style={styles.chips}>
          <Chip label="All" selected={category === null} onPress={() => setCategory(null)} />
          {categories.map((entry) => (
            <Chip
              key={entry}
              label={SKILL_CATEGORY_META[entry].short}
              selected={category === entry}
              onPress={() => setCategory(category === entry ? null : entry)}
            />
          ))}
        </View>
        {category ? (
          <AppText variant="caption">{SKILL_CATEGORY_META[category].description}</AppText>
        ) : null}
        <AppText variant="micro">
          {pool.length} scenario{pool.length === 1 ? '' : 's'} in the pool · {SESSION_SIZE} per session
        </AppText>
      </Card>

      <PrimaryButton label="Enter pro lab" icon="flame" onPress={start} disabled={pool.length === 0} />
      <SecondaryButton label="Train situation basics" onPress={() => router.push('/training/situation')} />
      <SecondaryButton label="Back" onPress={() => router.back()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: {
    gap: spacing.sm,
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  filters: {
    gap: spacing.md,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
});
