import type { MistakeItem, RepetitionStatus } from '@/domain/training';

/**
 * Interval repetition tuned for a training app rather than vocabulary:
 * a missed scenario comes back the same day, a solved one moves to the
 * 1 → 3 → 7 → 16 day ladder. Four clean reviews retire an error from the
 * queue, but the row stays as evidence for the dashboard.
 */
export const REVIEW_PASS_SCORE = 7;
export const MASTERY_REPETITIONS = 4;
export const MASTERY_SCORE = 8;
export const MIN_EASE = 1.3;
export const INITIAL_EASE = 2.5;
const REVIEW_LADDER_DAYS = [1, 3, 7, 16];

export type RepetitionPlan = {
  ease: number;
  intervalDays: number;
  repetitions: number;
  lapses: number;
  dueAt: string;
  status: RepetitionStatus;
};

export function addHours(date: Date, hours: number): Date {
  return new Date(date.getTime() + hours * 60 * 60 * 1000);
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + Math.round(days * 100) / 100);
  next.setHours(next.getHours());
  return next;
}

export function formatTimestamp(date: Date): string {
  const pad = (value: number) => `${value}`.padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

/** First or repeated failure: the item is relearned tomorrow-ish, ease drops. */
export function scheduleMiss(
  existing: Pick<MistakeItem, 'ease' | 'lapses'> | null,
  now: Date,
): RepetitionPlan {
  const ease = existing ? Math.max(MIN_EASE, existing.ease - 0.2) : INITIAL_EASE;
  return {
    ease: Math.round(ease * 100) / 100,
    intervalDays: 0,
    repetitions: 0,
    lapses: (existing?.lapses ?? 0) + 1,
    dueAt: formatTimestamp(addHours(now, existing ? 2 : 4)),
    status: 'learning',
  };
}

/** Successful review: move up the ladder or retire the item. */
export function scheduleReview(
  existing: Pick<MistakeItem, 'ease' | 'intervalDays' | 'repetitions' | 'lapses' | 'bestScore'>,
  score: number,
  now: Date,
): RepetitionPlan {
  const repetitions = existing.repetitions + 1;
  const bestScore = Math.max(existing.bestScore, score);
  const ladder = REVIEW_LADDER_DAYS[Math.min(repetitions - 1, REVIEW_LADDER_DAYS.length - 1)];
  const intervalDays =
    repetitions <= REVIEW_LADDER_DAYS.length
      ? ladder
      : Math.round(existing.intervalDays * existing.ease * 10) / 10;
  const mastered = repetitions >= MASTERY_REPETITIONS && bestScore >= MASTERY_SCORE;

  return {
    ease: existing.ease,
    intervalDays,
    repetitions,
    lapses: existing.lapses,
    dueAt: formatTimestamp(addDays(now, intervalDays)),
    status: mastered ? 'mastered' : 'review',
  };
}

export function isDue(item: Pick<MistakeItem, 'dueAt' | 'status'>, stamp: string): boolean {
  return item.status !== 'mastered' && item.dueAt <= stamp;
}
