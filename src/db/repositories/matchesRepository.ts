import { nowTimestamp, type MatchRow, toMatch } from '../mappers';
import type { SqlExecutor } from '../executor';
import type { MatchRecord, MatchResult, Position } from '@/domain/types';

export type MatchInput = {
  heroId: number | null;
  heroName: string;
  position: Position | null;
  result: MatchResult;
  mmrBefore: number;
  mmrAfter: number;
  durationMinutes: number | null;
  notes: string;
  playedAt?: string;
};

export const matchesRepository = {
  async list(exec: SqlExecutor, limit = 50): Promise<MatchRecord[]> {
    const rows = await exec.getAllAsync<MatchRow>(
      'SELECT * FROM MatchHistory ORDER BY played_at DESC, id DESC LIMIT ?',
      [limit],
    );
    return rows.map(toMatch);
  },

  async add(exec: SqlExecutor, input: MatchInput): Promise<MatchRecord> {
    const playedAt = input.playedAt ?? nowTimestamp();
    const result = await exec.runAsync(
      `INSERT INTO MatchHistory
        (hero_id, hero_name, position, result, mmr_before, mmr_after, duration_minutes, notes, played_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        input.heroId,
        input.heroName,
        input.position,
        input.result,
        input.mmrBefore,
        input.mmrAfter,
        input.durationMinutes,
        input.notes,
        playedAt,
        nowTimestamp(),
      ],
    );

    if (input.heroId) {
      await exec.runAsync(
        `UPDATE HeroPool
         SET matches = matches + 1, wins = wins + ?
         WHERE id = ?`,
        [input.result === 'win' ? 1 : 0, input.heroId],
      );
    }

    const row = await exec.getFirstAsync<MatchRow>('SELECT * FROM MatchHistory WHERE id = ?', [
      result.lastInsertRowId,
    ]);
    if (!row) throw new Error('Failed to save match');
    return toMatch(row);
  },

  async remove(exec: SqlExecutor, id: number): Promise<void> {
    const row = await exec.getFirstAsync<MatchRow>('SELECT * FROM MatchHistory WHERE id = ?', [id]);
    if (!row) return;
    if (row.hero_id) {
      await exec.runAsync(
        `UPDATE HeroPool SET matches = MAX(matches - 1, 0), wins = MAX(wins - ?, 0) WHERE id = ?`,
        [row.result === 'win' ? 1 : 0, row.hero_id],
      );
    }
    await exec.runAsync('DELETE FROM MatchHistory WHERE id = ?', [id]);
  },

  async summary(exec: SqlExecutor): Promise<{ matches: number; wins: number }> {
    const row = await exec.getFirstAsync<{ total: number; wins: number }>(
      `SELECT COUNT(*) AS total, COALESCE(SUM(CASE WHEN result = 'win' THEN 1 ELSE 0 END), 0) AS wins
       FROM MatchHistory`,
    );
    return { matches: row?.total ?? 0, wins: row?.wins ?? 0 };
  },
};
