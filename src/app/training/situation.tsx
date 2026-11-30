import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { DrillRunner } from '@/components/training/DrillRunner';
import {
  AppText,
  Card,
  Chip,
  PageHeader,
  PrimaryButton,
  Screen,
  SecondaryButton,
} from '@/components/ui';
import { getDatabase } from '@/db';
import { trainingRepository } from '@/db/repositories';
import type { Difficulty } from '@/domain/training';
import { DIFFICULTIES, DIFFICULTY_META } from '@/domain/training';
import { POSITIONS, POSITION_LABELS, type Position } from '@/domain/types';
import { drillsFor, pickDrill } from '@/features/coach/engine';
import type { SituationDrill } from '@/features/coach/types';
import { colors, spacing } from '@/theme/tokens';

const SESSION_SIZE = 5;

export default function SituationTrainerScreen() {
  const router = useRouter();
  const [position, setPosition] = useState<Position | null>('offlane');
  const [difficulty, setDifficulty] = useState<Difficulty | 'all'>('all');
  const [queue, setQueue] = useState<SituationDrill[] | null>(null);
  const [history, setHistory] = useState<{ drills: string[]; families: string[] }>({
    drills: [],
    families: [],
  });

  useEffect(() => {
    let active = true;
    getDatabase()
      .then(async ({ exec }) => {
        const [drills, families] = await Promise.all([
          trainingRepository.attemptedDrillIds(exec),
          trainingRepository.attemptedFamilyIds(exec),
        ]);
        if (active) setHistory({ drills, families });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [queue === null]);

  const pool = drillsFor({
    module: 'situation',
    position,
    difficulty: difficulty === 'all' ? null : difficulty,
  });

  const start = () => {
    const picked: SituationDrill[] = [];
    const usedIds = [...history.drills];
    const usedFamilies = [...history.families];
    for (let index = 0; index < SESSION_SIZE; index += 1) {
      const drill = pickDrill({
        filter: {
          module: 'situation',
          position,
          difficulty: difficulty === 'all' ? null : difficulty,
        },
        attemptedDrillIds: usedIds,
        attemptedFamilyIds: usedFamilies,
      });
      if (!drill) break;
      picked.push(drill);
      usedIds.push(drill.id);
      usedFamilies.push(drill.familyId);
    }
    if (picked.length > 0) setQueue(picked);
  };

  if (queue) {
    return (
      <Screen header={<PageHeader title="Situation trainer" subtitle="Context first, answer second" />}>
        <DrillRunner
          queue={queue}
          module="situation"
          onExit={() => {
            setQueue(null);
            router.back();
          }}
        />
      </Screen>
    );
  }

  return (
    <Screen header={<PageHeader title="Situation trainer" subtitle="Ranked-style decisions under a clock" />}>
      <Card style={styles.intro}>
        <AppText variant="heading">Read the game, then choose</AppText>
        <AppText variant="body" color={colors.textSecondary}>
          Every scenario gives the minute, items, team and map state. The score covers the decision,
          the read, risk, timing, team play and your reasoning. Wrong answers return later as a
          variant of the same lesson.
        </AppText>
        <AppText variant="caption">
          {pool.length} scenario{pool.length === 1 ? '' : 's'} match this filter · {SESSION_SIZE} per
          session
        </AppText>
      </Card>

      <Card style={styles.filters}>
        <AppText variant="label">Position</AppText>
        <View style={styles.chips}>
          <Chip label="All" selected={position === null} onPress={() => setPosition(null)} />
          {POSITIONS.map((entry) => (
            <Chip
              key={entry.value}
              label={POSITION_LABELS[entry.value]}
              selected={position === entry.value}
              onPress={() => setPosition(entry.value)}
            />
          ))}
        </View>

        <AppText variant="label">Difficulty</AppText>
        <View style={styles.chips}>
          <Chip
            label="All"
            selected={difficulty === 'all'}
            onPress={() => setDifficulty('all')}
          />
          {DIFFICULTIES.filter((entry) => entry.value === 'beginner' || entry.value === 'intermediate' || entry.value === 'advanced').map(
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
            ? 'Mixed difficulty. Immortal scenarios live in Pro Player Mode.'
            : DIFFICULTY_META[difficulty].description}
        </AppText>
      </Card>

      <Card tone="alt" style={styles.filters}>
        <AppText variant="label">What this session trains</AppText>
        <View style={styles.bullets}>
          {[
            'Decision quality inside the exact context, not trivia.',
            'Explaining the reasoning: the score covers what you missed.',
            'Error repetition: a wrong answer comes back as a nearby variant.',
          ].map((line) => (
            <AppText key={line} variant="caption">
              · {line}
            </AppText>
          ))}
        </View>
      </Card>

      <PrimaryButton label="Start session" icon="play" onPress={start} disabled={pool.length === 0} />
      <SecondaryButton label="Back" onPress={() => router.back()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: {
    gap: spacing.sm,
  },
  filters: {
    gap: spacing.md,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  bullets: {
    gap: 4,
  },
});
