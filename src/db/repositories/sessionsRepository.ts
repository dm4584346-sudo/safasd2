import { nowTimestamp, type SessionRow, toSession } from '../mappers';
import type { SqlExecutor } from '../executor';
import type { ScheduleBlock, TrainingSession } from '@/domain/types';

export type SessionStats = {
  planned: number;
  completed: number;
  skipped: number;
  minutesTrained: number;
};

export const sessionsRepository = {
  async listForDate(exec: SqlExecutor, date: string): Promise<TrainingSession[]> {
    const rows = await exec.getAllAsync<SessionRow>(
      'SELECT * FROM TrainingSessions WHERE date = ? ORDER BY id ASC',
      [date],
    );
    return rows.map(toSession);
  },

  async byId(exec: SqlExecutor, id: number): Promise<TrainingSession | null> {
    const row = await exec.getFirstAsync<SessionRow>('SELECT * FROM TrainingSessions WHERE id = ?', [id]);
    return row ? toSession(row) : null;
  },

  async listRecent(exec: SqlExecutor, limit = 20): Promise<TrainingSession[]> {
    const rows = await exec.getAllAsync<SessionRow>(
      'SELECT * FROM TrainingSessions ORDER BY date DESC, id DESC LIMIT ?',
      [limit],
    );
    return rows.map(toSession);
  },

  /**
   * Materialises today's plan from the schedule template.
   * Idempotent: the UNIQUE(date, block_id) constraint keeps reruns safe.
   */
  async ensurePlannedForDate(exec: SqlExecutor, date: string, blocks: ScheduleBlock[]): Promise<void> {
    for (const block of blocks) {
      await exec.runAsync(
        `INSERT OR IGNORE INTO TrainingSessions
          (block_id, title, type, date, status, planned_minutes, actual_minutes, notes, completed_at, created_at)
         VALUES (?, ?, ?, ?, 'planned', ?, 0, '', NULL, ?)`,
        [block.id, block.title, block.type, date, block.durationMinutes, nowTimestamp()],
      );
    }
  },

  /**
   * Reconciles today's plan with the current schedule without touching
   * completed/skipped rows or their ids: missing blocks are added, removed
   * blocks drop their untouched planned row, duration/name edits are applied.
   */
  async syncPlan(exec: SqlExecutor, date: string, blocks: ScheduleBlock[]): Promise<void> {
    const existing = await sessionsRepository.listForDate(exec, date);
    const blockIds = new Set(blocks.map((block) => block.id));

    for (const session of existing) {
      if (session.status === 'planned' && session.blockId !== null && !blockIds.has(session.blockId)) {
        await sessionsRepository.delete(exec, session.id);
      }
    }

    const byBlock = new Map(
      existing.filter((session) => session.blockId !== null).map((session) => [session.blockId as number, session]),
    );

    for (const block of blocks) {
      const current = byBlock.get(block.id);
      if (!current) {
        await exec.runAsync(
          `INSERT OR IGNORE INTO TrainingSessions
            (block_id, title, type, date, status, planned_minutes, actual_minutes, notes, completed_at, created_at)
           VALUES (?, ?, ?, ?, 'planned', ?, 0, '', NULL, ?)`,
          [block.id, block.title, block.type, date, block.durationMinutes, nowTimestamp()],
        );
      } else if (
        current.status === 'planned' &&
        (current.plannedMinutes !== block.durationMinutes ||
          current.title !== block.title ||
          current.type !== block.type)
      ) {
        await exec.runAsync(
          `UPDATE TrainingSessions SET title = ?, type = ?, planned_minutes = ? WHERE id = ?`,
          [block.title, block.type, block.durationMinutes, current.id],
        );
      }
    }
  },

  async complete(exec: SqlExecutor, id: number, actualMinutes?: number): Promise<void> {    const session = await sessionsRepository.byId(exec, id);
    if (!session || session.status === 'completed') return;
    await exec.runAsync(
      `UPDATE TrainingSessions
       SET status = 'completed', actual_minutes = ?, completed_at = ?
       WHERE id = ?`,
      [actualMinutes ?? session.plannedMinutes, nowTimestamp(), id],
    );
  },

  async reopen(exec: SqlExecutor, id: number): Promise<void> {
    await exec.runAsync(
      `UPDATE TrainingSessions SET status = 'planned', actual_minutes = 0, completed_at = NULL WHERE id = ?`,
      [id],
    );
  },

  async skip(exec: SqlExecutor, id: number): Promise<void> {
    await exec.runAsync(
      `UPDATE TrainingSessions SET status = 'skipped', actual_minutes = 0, completed_at = NULL WHERE id = ?`,
      [id],
    );
  },

  async setNotes(exec: SqlExecutor, id: number, notes: string): Promise<void> {
    await exec.runAsync('UPDATE TrainingSessions SET notes = ? WHERE id = ?', [notes, id]);
  },

  async delete(exec: SqlExecutor, id: number): Promise<void> {
    await exec.runAsync('DELETE FROM TrainingSessions WHERE id = ?', [id]);
  },

  async statsForDate(exec: SqlExecutor, date: string): Promise<SessionStats> {
    const row = await exec.getFirstAsync<{
      planned: number;
      completed: number;
      skipped: number;
      minutes: number;
    }>(
      `SELECT
        COUNT(*) AS planned,
        COALESCE(SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END), 0) AS completed,
        COALESCE(SUM(CASE WHEN status = 'skipped' THEN 1 ELSE 0 END), 0) AS skipped,
        COALESCE(SUM(CASE WHEN status = 'completed' THEN actual_minutes ELSE 0 END), 0) AS minutes
       FROM TrainingSessions WHERE date = ?`,
      [date],
    );
    return {
      planned: row?.planned ?? 0,
      completed: row?.completed ?? 0,
      skipped: row?.skipped ?? 0,
      minutesTrained: row?.minutes ?? 0,
    };
  },

  async completedDates(exec: SqlExecutor, limit = 120): Promise<string[]> {
    const rows = await exec.getAllAsync<{ date: string }>(
      `SELECT DISTINCT date FROM TrainingSessions
       WHERE status = 'completed' ORDER BY date DESC LIMIT ?`,
      [limit],
    );
    return rows.map((row) => row.date);
  },

  async completedCount(exec: SqlExecutor): Promise<number> {
    const row = await exec.getFirstAsync<{ count: number }>(
      `SELECT COUNT(*) AS count FROM TrainingSessions WHERE status = 'completed'`,
    );
    return row?.count ?? 0;
  },
};
