import { nowTimestamp } from '../mappers';
import { toCoachMessage, type CoachMessageRow } from '../trainingMappers';
import type { SqlExecutor } from '../executor';
import type { CoachMessageRecord, CoachRole } from '@/domain/training';

export const coachRepository = {
  async list(exec: SqlExecutor, limit = 40): Promise<CoachMessageRecord[]> {
    const rows = await exec.getAllAsync<CoachMessageRow>(
      'SELECT * FROM CoachMessages ORDER BY id DESC LIMIT ?',
      [limit],
    );
    return rows.map(toCoachMessage).reverse();
  },

  async add(
    exec: SqlExecutor,
    role: CoachRole,
    text: string,
    context: Record<string, string | number | null> = {},
  ): Promise<CoachMessageRecord> {
    const createdAt = nowTimestamp();
    const result = await exec.runAsync(
      'INSERT INTO CoachMessages (role, text, context, created_at) VALUES (?, ?, ?, ?)',
      [role, text, JSON.stringify(context), createdAt],
    );
    return { id: result.lastInsertRowId, role, text, context: JSON.stringify(context), createdAt };
  },

  async clear(exec: SqlExecutor): Promise<void> {
    await exec.runAsync('DELETE FROM CoachMessages');
  },
};
