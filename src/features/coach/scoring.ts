import type { AttemptCriteria, ScoreBreakdown, ScoreVerdict } from '@/domain/training';
import type { SituationDrill } from './types';

const WEIGHTS: Record<keyof AttemptCriteria, number> = {
  decision: 0.4,
  context: 0.15,
  risk: 0.1,
  timing: 0.1,
  teamplay: 0.1,
  argumentation: 0.15,
};

export function normalizeArgument(value: string): string {
  return value.toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim();
}

function clamp(value: number, min = 0, max = 10): number {
  return Math.min(max, Math.max(min, value));
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

/** Long answers are not automatically better, but structure matters a little. */
function lengthBonus(text: string): number {
  if (text.length >= 120) return 1.2;
  if (text.length >= 60) return 0.8;
  if (text.length >= 25) return 0.4;
  return 0;
}

const STRUCTURE_MARKERS = [
  'because',
  'therefore',
  'so that',
  'first',
  'then',
  'if ',
  'потому',
  'поэтому',
  'если',
  'затем',
  'сначала',
  'чтобы',
];

export type ArgumentEvaluation = {
  score: number;
  matched: string[];
  missed: string[];
  misconceptions: string[];
  hasArgument: boolean;
};

export function evaluateArgument(drill: SituationDrill, raw: string): ArgumentEvaluation {
  const text = normalizeArgument(raw);
  const hasArgument = text.length > 0;

  if (!hasArgument) {
    return { score: 3, matched: [], missed: drill.keyPoints.map((p) => p.label), misconceptions: [], hasArgument };
  }

  const matched: string[] = [];
  const missed: string[] = [];
  for (const point of drill.keyPoints) {
    if (point.patterns.some((pattern) => text.includes(pattern))) matched.push(point.label);
    else missed.push(point.label);
  }

  const misconceptions: string[] = [];
  let penalty = 0;
  for (const trap of drill.traps) {
    if (trap.patterns.some((pattern) => text.includes(pattern))) {
      misconceptions.push(trap.label);
      penalty += trap.penalty;
    }
  }

  const structure = STRUCTURE_MARKERS.some((marker) => text.includes(marker)) ? 0.5 : 0;
  const score = clamp(3 + lengthBonus(text) + matched.length * 1.1 + structure - penalty);

  return { score: round1(score), matched, missed, misconceptions, hasArgument };
}

export function verdictOf(total: number): ScoreVerdict {
  if (total >= 8) return 'strong';
  if (total >= 6) return 'acceptable';
  if (total >= 4.5) return 'weak';
  return 'mistake';
}

export function isMistake(total: number, optionScore: number): boolean {
  return optionScore < 6 || total < 5;
}

export function bestOption(drill: SituationDrill) {
  return [...drill.options].sort((a, b) => b.score - a.score)[0];
}

export function scoreAttempt(
  drill: SituationDrill,
  optionId: string,
  rawArgument: string,
): ScoreBreakdown & { optionScore: number; isMistake: boolean } {
  const option = drill.options.find((item) => item.id === optionId) ?? drill.options[0];
  const evaluation = evaluateArgument(drill, rawArgument);

  const criteria: AttemptCriteria = {
    decision: option.score,
    context: option.read,
    risk: option.risk,
    timing: option.timing,
    teamplay: option.teamplay,
    argumentation: evaluation.score,
  };

  const total = round1(
    (Object.keys(WEIGHTS) as (keyof AttemptCriteria)[]).reduce(
      (sum, key) => sum + criteria[key] * WEIGHTS[key],
      0,
    ),
  );

  const feedback: string[] = [];
  if (option.quality === 'best') {
    feedback.push(`Correct read: ${option.reasoning}`);
  } else if (option.quality === 'solid') {
    feedback.push(`Playable, but not the best line: ${option.reasoning}`);
  } else {
    feedback.push(`This line costs your team the game plan: ${option.reasoning}`);
  }
  feedback.push(`What usually happens next: ${option.consequence}`);

  if (!evaluation.hasArgument) {
    feedback.push(
      'You did not explain the decision. A correct option without reasoning is not proof that you can reproduce it.',
    );
  } else {
    if (evaluation.matched.length > 0) {
      feedback.push(`Your reasoning covered: ${evaluation.matched.join('; ')}.`);
    }
    if (evaluation.missed.length > 0) {
      feedback.push(`Your reasoning missed: ${evaluation.missed.slice(0, 3).join('; ')}.`);
    }
    if (evaluation.misconceptions.length > 0) {
      feedback.push(`Questionable assumptions: ${evaluation.misconceptions.join('; ')}.`);
    }
    if (option.score < 6 && evaluation.matched.length >= 2) {
      feedback.push(
        'You identified several correct factors but still chose a losing line. Analysing the situation is not the same as acting on it.',
      );
    }
  }

  const best = bestOption(drill);
  if (best.id !== option.id) {
    feedback.push(`The strongest line here: "${best.label}". ${best.reasoning}`);
  }

  const total10 = clamp(total) as number;

  return {
    total: total10,
    verdict: verdictOf(total10),
    criteria,
    matchedPoints: evaluation.matched,
    missedPoints: evaluation.missed,
    misconceptions: evaluation.misconceptions,
    feedback,
    coachLine: drill.coachNote,
    optionScore: option.score,
    isMistake: isMistake(total10, option.score),
  };
}
