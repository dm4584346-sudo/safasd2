import { getDatabase } from '@/db';
import type { SqlExecutor } from '@/db/executor';
import {
  profileRepository,
  progressRepository,
  repetitionRepository,
  trainingRepository,
} from '@/db/repositories';
import type { DrillModule, MistakeItem, ScoreBreakdown, TrainingAttempt } from '@/domain/training';
import type { Position } from '@/domain/types';
import type { SituationDrill } from '@/features/coach/types';
import { scoreAttempt } from '@/features/coach/scoring';
import {
  evaluateItemPick,
  type ItemPickResult,
  type ItemQuestion,
} from '@/features/item-builder/engine';
import { evaluateDraft, type DraftEvaluation } from '@/features/draft/engine';
import { toISODate } from '@/utils/date';

export type DrillAttemptResult = {
  attempt: TrainingAttempt;
  breakdown: ScoreBreakdown & { optionScore: number; isMistake: boolean };
  repetition: MistakeItem | null;
};

export type ItemAttemptResult = {
  attempt: TrainingAttempt;
  evaluation: ItemPickResult;
  repetition: MistakeItem | null;
};

export type DraftAttemptResult = {
  attempt: TrainingAttempt;
  evaluation: DraftEvaluation;
  repetition: MistakeItem | null;
};

async function afterAttempt(input: {
  module: DrillModule;
  category: TrainingAttempt['category'];
  familyId: string;
  difficulty: TrainingAttempt['difficulty'];
  position: Position | null;
  heroName: string;
  optionId: string;
  optionLabel: string;
  argument: string;
  context: string;
  score: number;
  verdict: TrainingAttempt['verdict'];
  durationSeconds: number;
  isMistake: boolean;
}, execOverride?: SqlExecutor): Promise<{ attempt: TrainingAttempt; repetition: MistakeItem | null }> {
  const exec = execOverride ?? (await getDatabase()).exec;
  const attempt = await trainingRepository.add(exec, {
    module: input.module,
    drillId: `${input.familyId}:${input.optionId}`,
    familyId: input.familyId,
    category: input.category,
    difficulty: input.difficulty,
    position: input.position,
    heroName: input.heroName,
    optionId: input.optionId,
    optionLabel: input.optionLabel,
    argument: input.argument,
    context: input.context,
    score: Math.round(input.score),
    verdict: input.verdict,
    durationSeconds: input.durationSeconds,
  });

  let repetition: MistakeItem | null = null;
  if (input.module === 'review') {
    repetition = await repetitionRepository.recordReview(exec, {
      familyId: input.familyId,
      score: input.score,
    });
  } else if (input.isMistake) {
    repetition = await repetitionRepository.recordMiss(exec, {
      category: input.category,
      familyId: input.familyId,
      attemptId: attempt.id,
      score: input.score,
      module: input.module,
      context: input.context,
    });
  } else {
    // A good answer inside a regular drill also shows the mistake is being fixed.
    repetition = await repetitionRepository.recordReview(exec, {
      familyId: input.familyId,
      score: input.score,
    });
  }

  await trainingRepository.logDrillSession(exec, input.module, input.durationSeconds / 60);

  const profile = await profileRepository.get(exec);
  if (profile) {
    await progressRepository.syncDay(exec, toISODate(new Date()), profile.currentMmr);
  }

  return { attempt, repetition };
}

export async function recordDrillAttempt(input: {
  module: DrillModule;
  drill: SituationDrill;
  optionId: string;
  argument: string;
  durationSeconds: number;
}, exec?: SqlExecutor): Promise<DrillAttemptResult> {
  const option =
    input.drill.options.find((item) => item.id === input.optionId) ?? input.drill.options[0];
  const breakdown = scoreAttempt(input.drill, option.id, input.argument);

  const { attempt, repetition } = await afterAttempt({
    module: input.module,
    category: input.drill.category,
    familyId: input.drill.familyId,
    difficulty: input.drill.difficulty,
    position: input.drill.position,
    heroName: input.drill.heroName,
    optionId: option.id,
    optionLabel: option.label,
    argument: input.argument,
    context: '',
    score: breakdown.total,
    verdict: breakdown.verdict,
    durationSeconds: input.durationSeconds,
    isMistake: breakdown.isMistake,
  }, exec);

  return { attempt, breakdown, repetition };
}

export async function recordItemAttempt(input: {
  question: ItemQuestion;
  chosenItemId: string;
  heroName: string;
  argument: string;
  durationSeconds: number;
}, exec?: SqlExecutor): Promise<ItemAttemptResult> {
  const evaluation = evaluateItemPick(input.question, input.chosenItemId);
  const verdictMap = {
    best: 'strong',
    good: 'acceptable',
    weak: 'weak',
    wrong: 'mistake',
  } as const;

  const { attempt, repetition } = await afterAttempt({
    module: 'item',
    category: 'itemization',
    familyId: `item:${input.question.position}:${input.question.heroSlug}`,
    difficulty: 'intermediate',
    position: input.question.position,
    heroName: input.heroName,
    optionId: input.chosenItemId,
    optionLabel: evaluation.chosen?.item.name ?? input.chosenItemId,
    argument: input.argument,
    context: JSON.stringify(input.question),
    score: evaluation.score,
    verdict: verdictMap[evaluation.verdict],
    durationSeconds: input.durationSeconds,
    isMistake: evaluation.verdict === 'wrong' || evaluation.verdict === 'weak',
  }, exec);

  return { attempt, evaluation, repetition };
}

export async function recordDraftAttempt(input: {
  position: Position;
  candidate: string;
  heroName: string;
  enemies: string[];
  allies: string[];
  argument: string;
  durationSeconds: number;
}, exec?: SqlExecutor): Promise<DraftAttemptResult> {
  const evaluation = evaluateDraft({
    position: input.position,
    candidate: input.candidate,
    enemies: input.enemies,
    allies: input.allies,
  });
  const verdictMap = {
    strong: 'strong',
    playable: 'acceptable',
    risky: 'weak',
    bad: 'mistake',
  } as const;

  const { attempt, repetition } = await afterAttempt({
    module: 'draft',
    category: 'draft',
    familyId: `draft:${input.position}`,
    difficulty: 'advanced',
    position: input.position,
    heroName: input.heroName,
    optionId: input.candidate,
    optionLabel: input.heroName,
    argument: input.argument,
    context: JSON.stringify({
      position: input.position,
      enemies: input.enemies,
      allies: input.allies,
    }),
    score: evaluation.score,
    verdict: verdictMap[evaluation.verdict],
    durationSeconds: input.durationSeconds,
    isMistake: evaluation.verdict === 'bad' || evaluation.verdict === 'risky',
  }, exec);

  return { attempt, evaluation, repetition };
}
