import { nowTimestamp } from '../mappers';
import { toAttempt, type AttemptRow } from '../trainingMappers';
import type { SqlExecutor } from '../executor';
import {
  MODULE_SESSION_TITLE,
  type AttemptInput,
  type CategoryPerformance,
  type DailyTrainingPoint,
  type DrillModule,
  type ModulePerformance,
  type TrainingAttempt,
  type TrainingDashboard,
} from '@/domain/training';
import type { SkillCategory } from '@/domain/training';
import { toISODate } from '@/utils/date';

const EXERCISE_ROW_TITLES = Object.values(MODULE_SESSION_TITLE);

type AggregateRow = { attempts: number; avg_score: number | null; accuracy: number | null };

function emptyDashboard(now: Date): TrainingDashboard {
  return {
    totalAttempts: 0,
    avgScore: 0,
    accuracy: 0,
    totalMinutes: 0,
    categories: [],
    modules: [],
    week: buildEmptyWeek(now),
    month: buildEmptyMonth(),
    mistakes: { open: 0, due: 0, fixed: 0, repeated: 0 },
    strongest: null,
    weakest: null,
  };
}

function buildEmptyWeek(now: Date): DailyTrainingPoint[] {
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(now);
    date.setDate(date.getDate() - (6 - index));
    return { date: toISODate(date), attempts: 0, avgScore: 0, minutes: 0 };
  });
}

function buildEmptyMonth() {
  return ['This week', 'Last week', '2 weeks ago', '3 weeks ago'].map((label) => ({
    label,
    attempts: 0,
    avgScore: 0,
  }));
}

export const trainingRepository = {
  async add(exec: SqlExecutor, input: AttemptInput): Promise<TrainingAttempt> {
    const createdAt = nowTimestamp();
    const result = await exec.runAsync(
      `INSERT INTO TrainingAttempts
        (module, drill_id, family_id, category, difficulty, position, hero_name,
         option_id, option_label, argument, context, score, verdict, duration_seconds, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        input.module,
        input.drillId,
        input.familyId,
        input.category,
        input.difficulty,
        input.position,
        input.heroName,
        input.optionId,
        input.optionLabel,
        input.argument,
        input.context,
        input.score,
        input.verdict,
        input.durationSeconds,
        createdAt,
      ],
    );
    return { ...input, id: result.lastInsertRowId, createdAt };
  },

  async recent(exec: SqlExecutor, limit = 20): Promise<TrainingAttempt[]> {
    const rows = await exec.getAllAsync<AttemptRow>(
      'SELECT * FROM TrainingAttempts ORDER BY id DESC LIMIT ?',
      [limit],
    );
    return rows.map(toAttempt);
  },

  async lastAttempt(exec: SqlExecutor): Promise<TrainingAttempt | null> {
    const row = await exec.getFirstAsync<AttemptRow>(
      'SELECT * FROM TrainingAttempts ORDER BY id DESC LIMIT 1',
    );
    return row ? toAttempt(row) : null;
  },

  async countForFamily(exec: SqlExecutor, familyId: string): Promise<number> {
    const row = await exec.getFirstAsync<{ total: number }>(
      'SELECT COUNT(*) AS total FROM TrainingAttempts WHERE family_id = ?',
      [familyId],
    );
    return row?.total ?? 0;
  },

  async attemptedDrillIds(exec: SqlExecutor): Promise<string[]> {
    const rows = await exec.getAllAsync<{ drill_id: string }>(
      'SELECT DISTINCT drill_id FROM TrainingAttempts',
    );
    return rows.map((row) => row.drill_id);
  },

  async attemptedFamilyIds(exec: SqlExecutor): Promise<string[]> {
    const rows = await exec.getAllAsync<{ family_id: string }>(
      'SELECT DISTINCT family_id FROM TrainingAttempts',
    );
    return rows.map((row) => row.family_id);
  },

  async dashboard(exec: SqlExecutor, now: Date = new Date()): Promise<TrainingDashboard> {
    const totals = await exec.getFirstAsync<{
      total: number;
      avg_score: number | null;
      accuracy: number | null;
      seconds: number | null;
    }>(
      `SELECT
         COUNT(*) AS total,
         AVG(score) AS avg_score,
         AVG(CASE WHEN score >= 7 THEN 1.0 ELSE 0.0 END) AS accuracy,
         COALESCE(SUM(duration_seconds), 0) AS seconds
       FROM TrainingAttempts`,
    );

    if (!totals || totals.total === 0) {
      const dashboard = emptyDashboard(now);
      dashboard.mistakes = await trainingRepository.mistakeStats(exec);
      return dashboard;
    }

    const categoryRows = await exec.getAllAsync<
      AggregateRow & { category: string; last_at: string | null }
    >(
      `SELECT category,
              COUNT(*) AS attempts,
              AVG(score) AS avg_score,
              AVG(CASE WHEN score >= 7 THEN 1.0 ELSE 0.0 END) AS accuracy,
              MAX(created_at) AS last_at
         FROM TrainingAttempts
        GROUP BY category
        ORDER BY attempts DESC`,
    );

    const categories: CategoryPerformance[] = categoryRows.map((row) => ({
      category: row.category as SkillCategory,
      attempts: row.attempts,
      avgScore: round(row.avg_score ?? 0),
      accuracy: round(row.accuracy ?? 0),
      lastAttemptAt: row.last_at,
    }));

    const moduleRows = await exec.getAllAsync<AggregateRow & { module: string }>(
      `SELECT module, COUNT(*) AS attempts, AVG(score) AS avg_score, NULL AS accuracy
         FROM TrainingAttempts
        GROUP BY module
        ORDER BY attempts DESC`,
    );

    const modules: ModulePerformance[] = moduleRows.map((row) => ({
      module: row.module as DrillModule,
      attempts: row.attempts,
      avgScore: round(row.avg_score ?? 0),
    }));

    const dayStart = new Date(now);
    dayStart.setHours(0, 0, 0, 0);
    const monthStart = new Date(dayStart);
    monthStart.setDate(monthStart.getDate() - 27);

    const dailyRows = await exec.getAllAsync<{
      date: string;
      attempts: number;
      avg_score: number;
      seconds: number;
    }>(
      `SELECT substr(created_at, 1, 10) AS date,
              COUNT(*) AS attempts,
              AVG(score) AS avg_score,
              COALESCE(SUM(duration_seconds), 0) AS seconds
         FROM TrainingAttempts
        WHERE substr(created_at, 1, 10) >= ?
        GROUP BY date
        ORDER BY date ASC`,
      [toISODate(monthStart)],
    );

    const dailyMap = new Map(dailyRows.map((row) => [row.date, row]));

    const week = buildEmptyWeek(now).map((point) => {
      const row = dailyMap.get(point.date);
      return row
        ? {
            date: point.date,
            attempts: row.attempts,
            avgScore: round(row.avg_score),
            minutes: Math.round(row.seconds / 60),
          }
        : point;
    });

    const month = buildEmptyMonth();
    for (const [date, row] of dailyMap) {
      const diff = Math.floor(
        (dayStart.getTime() - new Date(`${date}T00:00:00`).getTime()) / (24 * 60 * 60 * 1000),
      );
      if (diff < 0) continue;
      const bucket = month[Math.min(3, Math.floor(diff / 7))];
      bucket.attempts += row.attempts;
      bucket.avgScore = round(
        (bucket.avgScore * (bucket.attempts - row.attempts) + row.avg_score * row.attempts) /
          bucket.attempts,
      );
    }

    const mistakes = await trainingRepository.mistakeStats(exec);
    const ranked = [...categories].sort((a, b) => b.avgScore - a.avgScore);
    const synthetic = ranked.length > 0;

    return {
      totalAttempts: totals.total,
      avgScore: round(totals.avg_score ?? 0),
      accuracy: round(totals.accuracy ?? 0),
      totalMinutes: Math.round((totals.seconds ?? 0) / 60),
      categories,
      modules,
      week,
      month,
      mistakes,
      strongest: synthetic ? ranked[0] : null,
      weakest: synthetic ? ranked[ranked.length - 1] : null,
    };
  },

  async mistakeStats(exec: SqlExecutor): Promise<TrainingDashboard['mistakes']> {
    const stamp = nowTimestamp();
    const row = await exec.getFirstAsync<{
      open: number;
      due: number;
      fixed: number;
      repeated: number;
    }>(
      `SELECT
         COALESCE(SUM(CASE WHEN status <> 'mastered' THEN 1 ELSE 0 END), 0) AS open,
         COALESCE(SUM(CASE WHEN status <> 'mastered' AND due_at <= ? THEN 1 ELSE 0 END), 0) AS due,
         COALESCE(SUM(CASE WHEN repetitions >= 1 AND best_score >= 7 THEN 1 ELSE 0 END), 0) AS fixed,
         COALESCE(SUM(CASE WHEN lapses > 1 THEN lapses - 1 ELSE 0 END), 0) AS repeated
       FROM MistakeQueue`,
      [stamp],
    );
    return {
      open: row?.open ?? 0,
      due: row?.due ?? 0,
      fixed: row?.fixed ?? 0,
      repeated: row?.repeated ?? 0,
    };
  },

  /**
   * Writes a completed drill run into the training history as a session
   * marker for the day. Idempotent per module: minutes accumulate on the
   * existing row instead of creating a new session for every answer.
   */
  async logDrillSession(exec: SqlExecutor, module: DrillModule, minutes: number): Promise<void> {
    const title = MODULE_SESSION_TITLE[module];
    const date = toISODate(new Date());
    const stamp = nowTimestamp();
    const existing = await exec.getFirstAsync<{ id: number }>(
      'SELECT id FROM TrainingSessions WHERE date = ? AND block_id IS NULL AND title = ? LIMIT 1',
      [date, title],
    );

    if (existing) {
      await exec.runAsync(
        `UPDATE TrainingSessions
            SET status = 'completed',
                actual_minutes = actual_minutes + ?,
                completed_at = ?
          WHERE id = ?`,
        [Math.max(1, Math.round(minutes)), stamp, existing.id],
      );
      return;
    }

    const type = module === 'item' || module === 'draft' ? 'analysis' : 'situational';
    await exec.runAsync(
      `INSERT INTO TrainingSessions
        (block_id, title, type, date, status, planned_minutes, actual_minutes, notes, completed_at, created_at)
       VALUES (NULL, ?, ?, ?, 'completed', 0, ?, '', ?, ?)`,
      [title, type, date, Math.max(1, Math.round(minutes)), stamp, stamp],
    );
  },
};

function round(value: number): number {
  return Math.round(value * 10) / 10;
}

export { EXERCISE_ROW_TITLES };
