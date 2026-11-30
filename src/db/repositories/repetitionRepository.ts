import { nowTimestamp } from '../mappers';
import { toMistake, type MistakeRow } from '../trainingMappers';
import type { SqlExecutor } from '../executor';
import type { DrillModule, MistakeItem, SkillCategory } from '@/domain/training';
import { formatTimestamp, scheduleMiss, scheduleReview } from '@/features/coach/repetition';

export const repetitionRepository = {
  async listDue(exec: SqlExecutor, stamp: string = nowTimestamp(), limit = 10): Promise<MistakeItem[]> {
    const rows = await exec.getAllAsync<MistakeRow>(
      `SELECT * FROM MistakeQueue
        WHERE status <> 'mastered' AND due_at <= ?
        ORDER BY due_at ASC, lapses DESC
        LIMIT ?`,
      [stamp, limit],
    );
    return rows.map(toMistake);
  },

  async listOpen(exec: SqlExecutor, limit = 30): Promise<MistakeItem[]> {
    const rows = await exec.getAllAsync<MistakeRow>(
      `SELECT * FROM MistakeQueue
        WHERE status <> 'mastered'
        ORDER BY due_at ASC
        LIMIT ?`,
      [limit],
    );
    return rows.map(toMistake);
  },

  async listAll(exec: SqlExecutor, limit = 50): Promise<MistakeItem[]> {
    const rows = await exec.getAllAsync<MistakeRow>(
      'SELECT * FROM MistakeQueue ORDER BY updated_at DESC LIMIT ?',
      [limit],
    );
    return rows.map(toMistake);
  },

  async byFamily(exec: SqlExecutor, familyId: string): Promise<MistakeItem | null> {
    const row = await exec.getFirstAsync<MistakeRow>(
      'SELECT * FROM MistakeQueue WHERE family_id = ?',
      [familyId],
    );
    return row ? toMistake(row) : null;
  },

  async countDue(exec: SqlExecutor, stamp: string = nowTimestamp()): Promise<number> {
    const row = await exec.getFirstAsync<{ total: number }>(
      `SELECT COUNT(*) AS total FROM MistakeQueue WHERE status <> 'mastered' AND due_at <= ?`,
      [stamp],
    );
    return row?.total ?? 0;
  },

  /** Records a missed scenario. A second miss of the same family escalates. */
  async recordMiss(
    exec: SqlExecutor,
    input: {
      category: SkillCategory;
      familyId: string;
      attemptId: number;
      score: number;
      module: DrillModule;
      context: string;
    },
    now: Date = new Date(),
  ): Promise<MistakeItem> {
    const existing = await repetitionRepository.byFamily(exec, input.familyId);
    const plan = scheduleMiss(existing, now);
    const stamp = formatTimestamp(now);
    const bestScore = Math.max(existing?.bestScore ?? 0, input.score);

    if (existing) {
      await exec.runAsync(
        `UPDATE MistakeQueue
            SET category = ?, source_attempt_id = ?, module = ?, context = ?, ease = ?, interval_days = ?,
                repetitions = ?, lapses = ?, due_at = ?, status = ?,
                last_score = ?, best_score = ?, updated_at = ?
          WHERE id = ?`,
        [
          input.category,
          input.attemptId,
          input.module,
          input.context,
          plan.ease,
          plan.intervalDays,
          plan.repetitions,
          plan.lapses,
          plan.dueAt,
          plan.status,
          input.score,
          bestScore,
          stamp,
          existing.id,
        ],
      );
      return {
        ...existing,
        category: input.category,
        sourceAttemptId: input.attemptId,
        module: input.module,
        context: input.context,
        ...plan,
        lastScore: input.score,
        bestScore,
        updatedAt: stamp,
      };
    }

    const createdAt = nowTimestamp();
    const result = await exec.runAsync(
      `INSERT INTO MistakeQueue
        (category, family_id, source_attempt_id, module, context, ease, interval_days,
         repetitions, lapses, due_at, status, last_score, best_score, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        input.category,
        input.familyId,
        input.attemptId,
        input.module,
        input.context,
        plan.ease,
        plan.intervalDays,
        plan.repetitions,
        plan.lapses,
        plan.dueAt,
        plan.status,
        input.score,
        bestScore,
        createdAt,
        stamp,
      ],
    );

    return {
      id: result.lastInsertRowId,
      category: input.category,
      familyId: input.familyId,
      sourceAttemptId: input.attemptId,
      module: input.module,
      context: input.context,
      ...plan,
      lastScore: input.score,
      bestScore,
      createdAt,
      updatedAt: stamp,
    };
  },

  /** Records a review result for an item already in the queue. */
  async recordReview(
    exec: SqlExecutor,
    input: { familyId: string; score: number },
    now: Date = new Date(),
  ): Promise<MistakeItem | null> {
    const existing = await repetitionRepository.byFamily(exec, input.familyId);
    if (!existing) return null;

    const stamp = formatTimestamp(now);
    const passed = input.score >= 7;
    const bestScore = Math.max(existing.bestScore, input.score);

    if (passed) {
      const plan = scheduleReview({ ...existing, bestScore }, input.score, now);
      await exec.runAsync(
        `UPDATE MistakeQueue
            SET ease = ?, interval_days = ?, repetitions = ?, lapses = ?,
                due_at = ?, status = ?, last_score = ?, best_score = ?, updated_at = ?
          WHERE id = ?`,
        [
          plan.ease,
          plan.intervalDays,
          plan.repetitions,
          plan.lapses,
          plan.dueAt,
          plan.status,
          input.score,
          bestScore,
          stamp,
          existing.id,
        ],
      );
      return { ...existing, ...plan, lastScore: input.score, bestScore, updatedAt: stamp };
    }

    const plan = scheduleMiss(existing, now);
    await exec.runAsync(
      `UPDATE MistakeQueue
          SET ease = ?, interval_days = ?, repetitions = ?, lapses = ?,
              due_at = ?, status = ?, last_score = ?, best_score = ?, updated_at = ?
        WHERE id = ?`,
      [
        plan.ease,
        plan.intervalDays,
        plan.repetitions,
        plan.lapses,
        plan.dueAt,
        plan.status,
        input.score,
        bestScore,
        stamp,
        existing.id,
      ],
    );
    return { ...existing, ...plan, lastScore: input.score, bestScore, updatedAt: stamp };
  },
};
