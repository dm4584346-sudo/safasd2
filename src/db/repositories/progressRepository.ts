import { nowTimestamp, type ProgressRow, type StatisticRow, toProgress, toStatistic } from '../mappers';
import type { SqlExecutor } from '../executor';
import type { TrainingStatistic, UserProgress } from '@/domain/types';
import { computeStreak } from '@/domain/analytics';
import { sessionsRepository } from './sessionsRepository';

export type DayAggregate = {
  matches: number;
  wins: number;
  sessionsPlanned: number;
  sessionsCompleted: number;
  minutesTrained: number;
  tasksCompleted: number;
  exercisesCompleted: number;
};

export const progressRepository = {
  async get(exec: SqlExecutor, date: string): Promise<UserProgress | null> {
    const row = await exec.getFirstAsync<ProgressRow>('SELECT * FROM UserProgress WHERE date = ?', [date]);
    return row ? toProgress(row) : null;
  },

  async list(exec: SqlExecutor, limit = 30): Promise<UserProgress[]> {
    const rows = await exec.getAllAsync<ProgressRow>(
      'SELECT * FROM UserProgress ORDER BY date DESC LIMIT ?',
      [limit],
    );
    return rows.map(toProgress).reverse();
  },

  async listStatistics(exec: SqlExecutor, limit = 30): Promise<TrainingStatistic[]> {
    const rows = await exec.getAllAsync<StatisticRow>(
      'SELECT * FROM TrainingStatistics ORDER BY date DESC LIMIT ?',
      [limit],
    );
    return rows.map(toStatistic).reverse();
  },

  async aggregateForDate(exec: SqlExecutor, date: string): Promise<DayAggregate> {
    const sessions = await exec.getFirstAsync<{
      planned: number;
      completed: number;
      minutes: number;
      tasks: number;
      exercises: number;
    }>(
      `SELECT
        COUNT(*) AS planned,
        COALESCE(SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END), 0) AS completed,
        COALESCE(SUM(CASE WHEN status = 'completed' THEN actual_minutes ELSE 0 END), 0) AS minutes,
        COALESCE(SUM(CASE WHEN status = 'completed' AND type <> 'break' THEN 1 ELSE 0 END), 0) AS tasks,
        COALESCE(SUM(CASE WHEN status = 'completed' AND type IN ('mechanics', 'situational', 'theory')
                          AND title NOT LIKE 'Skill drills%' THEN 1 ELSE 0 END), 0) AS exercises
       FROM TrainingSessions WHERE date = ?`,
      [date],
    );

    // Phase 2: every graded drill answer counts as an exercise, so the
    // existing progress screen reflects training without a second counter.
    const attempts = await exec.getFirstAsync<{ total: number }>(
      `SELECT COUNT(*) AS total FROM TrainingAttempts WHERE substr(created_at, 1, 10) = ?`,
      [date],
    );

    const matches = await exec.getFirstAsync<{ total: number; wins: number }>(
      `SELECT COUNT(*) AS total, COALESCE(SUM(CASE WHEN result = 'win' THEN 1 ELSE 0 END), 0) AS wins
       FROM MatchHistory WHERE substr(played_at, 1, 10) = ?`,
      [date],
    );

    return {
      matches: matches?.total ?? 0,
      wins: matches?.wins ?? 0,
      sessionsPlanned: sessions?.planned ?? 0,
      sessionsCompleted: sessions?.completed ?? 0,
      minutesTrained: sessions?.minutes ?? 0,
      tasksCompleted: sessions?.tasks ?? 0,
      exercisesCompleted: (sessions?.exercises ?? 0) + (attempts?.total ?? 0),
    };
  },

  /**
   * Recomputes the daily aggregates from source tables (idempotent).
   * Every completed session / logged match calls this for its own date,
   * so UserProgress and TrainingStatistics never drift from the raw data.
   */
  async syncDay(exec: SqlExecutor, date: string, currentMmr: number): Promise<UserProgress> {
    const aggregate = await progressRepository.aggregateForDate(exec, date);
    const completedDates = await sessionsRepository.completedDates(exec);
    const streak = computeStreak(completedDates, date);
    const updatedAt = nowTimestamp();

    await exec.runAsync(
      `INSERT INTO TrainingStatistics
        (date, sessions_planned, sessions_completed, minutes_trained, tasks_completed, exercises_completed, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(date) DO UPDATE SET
         sessions_planned = excluded.sessions_planned,
         sessions_completed = excluded.sessions_completed,
         minutes_trained = excluded.minutes_trained,
         tasks_completed = excluded.tasks_completed,
         exercises_completed = excluded.exercises_completed,
         updated_at = excluded.updated_at`,
      [
        date,
        aggregate.sessionsPlanned,
        aggregate.sessionsCompleted,
        aggregate.minutesTrained,
        aggregate.tasksCompleted,
        aggregate.exercisesCompleted,
        updatedAt,
      ],
    );

    await exec.runAsync(
      `INSERT INTO UserProgress
        (date, mmr, matches, wins, training_minutes, sessions_completed, tasks_completed,
         exercises_completed, streak, strengths, weaknesses, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, '[]', '[]', ?)
       ON CONFLICT(date) DO UPDATE SET
         mmr = excluded.mmr,
         matches = excluded.matches,
         wins = excluded.wins,
         training_minutes = excluded.training_minutes,
         sessions_completed = excluded.sessions_completed,
         tasks_completed = excluded.tasks_completed,
         exercises_completed = excluded.exercises_completed,
         streak = excluded.streak,
         updated_at = excluded.updated_at`,
      [
        date,
        currentMmr,
        aggregate.matches,
        aggregate.wins,
        aggregate.minutesTrained,
        aggregate.sessionsCompleted,
        aggregate.tasksCompleted,
        aggregate.exercisesCompleted,
        streak,
        updatedAt,
      ],
    );

    const row = await progressRepository.get(exec, date);
    if (!row) throw new Error('Failed to sync progress');
    return row;
  },

  async setFocusAreas(
    exec: SqlExecutor,
    date: string,
    areas: { strengths?: string[]; weaknesses?: string[] },
  ): Promise<void> {
    const existing = await progressRepository.get(exec, date);
    const strengths = areas.strengths ?? existing?.strengths ?? [];
    const weaknesses = areas.weaknesses ?? existing?.weaknesses ?? [];
    await exec.runAsync(
      `UPDATE UserProgress SET strengths = ?, weaknesses = ?, updated_at = ? WHERE date = ?`,
      [JSON.stringify(strengths), JSON.stringify(weaknesses), nowTimestamp(), date],
    );
  },

  async totals(exec: SqlExecutor): Promise<{
    matches: number;
    wins: number;
    trainingMinutes: number;
    sessionsCompleted: number;
    tasksCompleted: number;
  }> {
    const matches = await exec.getFirstAsync<{ total: number; wins: number }>(
      `SELECT COUNT(*) AS total, COALESCE(SUM(CASE WHEN result = 'win' THEN 1 ELSE 0 END), 0) AS wins FROM MatchHistory`,
    );
    const sessions = await exec.getFirstAsync<{ minutes: number; completed: number; tasks: number }>(
      `SELECT
        COALESCE(SUM(CASE WHEN status = 'completed' THEN actual_minutes ELSE 0 END), 0) AS minutes,
        COALESCE(SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END), 0) AS completed,
        COALESCE(SUM(CASE WHEN status = 'completed' AND type <> 'break' THEN 1 ELSE 0 END), 0) AS tasks
       FROM TrainingSessions`,
    );
    return {
      matches: matches?.total ?? 0,
      wins: matches?.wins ?? 0,
      trainingMinutes: sessions?.minutes ?? 0,
      sessionsCompleted: sessions?.completed ?? 0,
      tasksCompleted: sessions?.tasks ?? 0,
    };
  },
};
