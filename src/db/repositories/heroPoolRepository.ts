import { nowTimestamp, type HeroRow, toHero } from '../mappers';
import type { SqlExecutor } from '../executor';
import type { HeroPoolEntry, Position } from '@/domain/types';

export type HeroInput = {
  slug: string;
  name: string;
  position: Position | null;
  accentColor: string;
  matches?: number;
  wins?: number;
  masteryLevel?: number;
  strengths?: string[];
  weaknesses?: string[];
};

export const heroPoolRepository = {
  async list(exec: SqlExecutor): Promise<HeroPoolEntry[]> {
    const rows = await exec.getAllAsync<HeroRow>('SELECT * FROM HeroPool ORDER BY created_at ASC');
    return rows.map(toHero);
  },

  async bySlug(exec: SqlExecutor, slug: string): Promise<HeroPoolEntry | null> {
    const row = await exec.getFirstAsync<HeroRow>('SELECT * FROM HeroPool WHERE slug = ?', [slug]);
    return row ? toHero(row) : null;
  },

  async add(exec: SqlExecutor, input: HeroInput): Promise<HeroPoolEntry> {
    await exec.runAsync(
      `INSERT OR IGNORE INTO HeroPool
        (slug, name, position, matches, wins, mastery_level, strengths, weaknesses, accent_color, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        input.slug,
        input.name,
        input.position,
        input.matches ?? 0,
        input.wins ?? 0,
        input.masteryLevel ?? 1,
        JSON.stringify(input.strengths ?? []),
        JSON.stringify(input.weaknesses ?? []),
        input.accentColor,
        nowTimestamp(),
      ],
    );
    const hero = await heroPoolRepository.bySlug(exec, input.slug);
    if (!hero) throw new Error(`Failed to add hero ${input.slug}`);
    return hero;
  },

  async update(
    exec: SqlExecutor,
    id: number,
    patch: Partial<Pick<HeroPoolEntry, 'position' | 'masteryLevel' | 'strengths' | 'weaknesses' | 'matches' | 'wins'>>,
  ): Promise<void> {
    const current = await exec.getFirstAsync<HeroRow>('SELECT * FROM HeroPool WHERE id = ?', [id]);
    if (!current) return;

    const merged = {
      position: patch.position !== undefined ? patch.position : current.position,
      masteryLevel: patch.masteryLevel ?? current.mastery_level,
      strengths: patch.strengths ?? JSON.parse(current.strengths || '[]') as string[],
      weaknesses: patch.weaknesses ?? JSON.parse(current.weaknesses || '[]') as string[],
      matches: patch.matches ?? current.matches,
      wins: patch.wins ?? current.wins,
    };

    await exec.runAsync(
      `UPDATE HeroPool SET position = ?, mastery_level = ?, strengths = ?, weaknesses = ?, matches = ?, wins = ?
       WHERE id = ?`,
      [
        merged.position,
        merged.masteryLevel,
        JSON.stringify(merged.strengths),
        JSON.stringify(merged.weaknesses),
        merged.matches,
        merged.wins,
        id,
      ],
    );
  },

  async remove(exec: SqlExecutor, id: number): Promise<void> {
    await exec.runAsync('DELETE FROM HeroPool WHERE id = ?', [id]);
  },

  async count(exec: SqlExecutor): Promise<number> {
    const row = await exec.getFirstAsync<{ count: number }>('SELECT COUNT(*) as count FROM HeroPool');
    return row?.count ?? 0;
  },
};
