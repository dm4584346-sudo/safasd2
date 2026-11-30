import { nowTimestamp, type ScheduleRow, toScheduleBlock } from '../mappers';
import type { SqlExecutor } from '../executor';
import type { ScheduleBlock, TrainingBlockType } from '@/domain/types';
import { DEFAULT_SCHEDULE_TEMPLATE } from '@/domain/scheduleTemplate';

export type BlockInput = {
  title: string;
  type: TrainingBlockType;
  startTime: string;
  durationMinutes: number;
  isBreak: boolean;
  dayOfWeek?: number | null;
  sortOrder?: number;
};

export const scheduleRepository = {
  async list(exec: SqlExecutor, options?: { dayOfWeek?: number | null }): Promise<ScheduleBlock[]> {
    const hasDay = options?.dayOfWeek !== undefined && options?.dayOfWeek !== null;
    const rows = hasDay
      ? await exec.getAllAsync<ScheduleRow>(
          'SELECT * FROM TrainingSchedule WHERE active = 1 AND (day_of_week IS NULL OR day_of_week = ?) ORDER BY sort_order ASC, start_time ASC',
          [options?.dayOfWeek ?? null],
        )
      : await exec.getAllAsync<ScheduleRow>(
          'SELECT * FROM TrainingSchedule WHERE active = 1 ORDER BY sort_order ASC, start_time ASC',
        );
    return rows.map(toScheduleBlock);
  },

  async byId(exec: SqlExecutor, id: number): Promise<ScheduleBlock | null> {
    const row = await exec.getFirstAsync<ScheduleRow>('SELECT * FROM TrainingSchedule WHERE id = ?', [id]);
    return row ? toScheduleBlock(row) : null;
  },

  async add(exec: SqlExecutor, input: BlockInput): Promise<ScheduleBlock> {
    const result = await exec.runAsync(
      `INSERT INTO TrainingSchedule
        (title, type, start_time, duration_minutes, day_of_week, is_break, sort_order, active, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)`,
      [
        input.title,
        input.type,
        input.startTime,
        input.durationMinutes,
        input.dayOfWeek ?? null,
        input.isBreak ? 1 : 0,
        input.sortOrder ?? 0,
        nowTimestamp(),
      ],
    );
    const block = await scheduleRepository.byId(exec, result.lastInsertRowId);
    if (!block) throw new Error('Failed to create schedule block');
    return block;
  },

  async update(
    exec: SqlExecutor,
    id: number,
    patch: Partial<Pick<ScheduleBlock, 'title' | 'durationMinutes' | 'startTime' | 'active' | 'dayOfWeek' | 'sortOrder'>>,
  ): Promise<void> {
    const current = await scheduleRepository.byId(exec, id);
    if (!current) return;
    await exec.runAsync(
      `UPDATE TrainingSchedule SET title = ?, duration_minutes = ?, start_time = ?, active = ?, day_of_week = ?, sort_order = ?
       WHERE id = ?`,
      [
        patch.title ?? current.title,
        patch.durationMinutes ?? current.durationMinutes,
        patch.startTime ?? current.startTime,
        (patch.active ?? current.active) ? 1 : 0,
        patch.dayOfWeek !== undefined ? patch.dayOfWeek : current.dayOfWeek,
        patch.sortOrder ?? current.sortOrder,
        id,
      ],
    );
  },

  async remove(exec: SqlExecutor, id: number): Promise<void> {
    await exec.runAsync('DELETE FROM TrainingSchedule WHERE id = ?', [id]);
  },

  async count(exec: SqlExecutor): Promise<number> {
    const row = await exec.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) as count FROM TrainingSchedule WHERE active = 1',
    );
    return row?.count ?? 0;
  },

  /** Idempotent seeding: installs the starter 6h template only once. */
  async ensureSeed(exec: SqlExecutor): Promise<boolean> {
    const existing = await scheduleRepository.count(exec);
    if (existing > 0) return false;

    let sortOrder = 0;
    for (const block of DEFAULT_SCHEDULE_TEMPLATE) {
      await scheduleRepository.add(exec, {
        title: block.title,
        type: block.type,
        startTime: block.startTime,
        durationMinutes: block.durationMinutes,
        isBreak: block.isBreak,
        sortOrder,
      });
      sortOrder += 1;
    }
    return true;
  },
};
