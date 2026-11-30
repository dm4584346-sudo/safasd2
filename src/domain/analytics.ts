import type { TrainingSession } from './types';

/** Monday-first weekday index for an ISO date (0 = Monday). */
export function weekdayOfISO(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number);
  return (new Date(y, (m ?? 1) - 1, d ?? 1).getDay() + 6) % 7;
}

/**
 * Consecutive training days ending today or yesterday.
 * A day counts when at least one session was completed on it.
 */
export function computeStreak(completedDates: string[], today: string): number {
  const unique = new Set(completedDates);
  if (unique.size === 0) return 0;

  const start = new Date(`${today}T00:00:00`);
  if (!unique.has(today)) {
    start.setDate(start.getDate() - 1);
  }

  let streak = 0;
  const cursor = new Date(start);
  while (streak < 3650) {
    const iso = `${cursor.getFullYear()}-${`${cursor.getMonth() + 1}`.padStart(2, '0')}-${`${cursor.getDate()}`.padStart(2, '0')}`;
    if (!unique.has(iso)) break;
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function winrate(wins: number, matches: number): number | null {
  if (matches <= 0) return null;
  return wins / matches;
}

export function formatWinrate(wins: number, matches: number): string {
  const rate = winrate(wins, matches);
  return rate === null ? '—' : `${Math.round(rate * 100)}%`;
}

export function mmrProgress(current: number, start: number, target: number): number {
  if (target <= start) return 1;
  return Math.min(1, Math.max(0, (current - start) / (target - start)));
}

export function mmrRemaining(current: number, target: number): number {
  return Math.max(0, target - current);
}

/** 120 XP per completed session, 60 per game played. Level curve is quadratic. */
export function playerLevel(completedSessions: number, matches: number): { level: number; xp: number; xpToNext: number } {
  const xp = completedSessions * 120 + matches * 60;
  let level = 1;
  let threshold = 0;
  while (level < 99) {
    const nextThreshold = threshold + level * 300;
    if (xp < nextThreshold) break;
    threshold = nextThreshold;
    level += 1;
  }
  const nextThreshold = threshold + level * 300;
  return { level, xp, xpToNext: Math.max(0, nextThreshold - xp) };
}

export function sessionTypeBreakdown(sessions: TrainingSession[]): Record<string, number> {
  return sessions.reduce<Record<string, number>>((acc, session) => {
    if (session.status !== 'completed') return acc;
    acc[session.type] = (acc[session.type] ?? 0) + session.actualMinutes;
    return acc;
  }, {});
}

export function focusTagStats(sessions: TrainingSession[]): { strongest: string | null; weakest: string | null } {
  const breakdown = sessionTypeBreakdown(sessions);
  const entries = Object.entries(breakdown).filter(([type]) => type !== 'break');
  if (entries.length === 0) return { strongest: null, weakest: null };
  const sorted = [...entries].sort((a, b) => b[1] - a[1]);
  return { strongest: sorted[0][0], weakest: sorted[sorted.length - 1][0] };
}
