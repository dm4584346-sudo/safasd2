import type { Difficulty, DrillModule, SkillCategory } from '@/domain/training';
import type { Position } from '@/domain/types';
import { BASE_SITUATIONS } from './content/situations';
import { PRO_SCENARIOS } from './content/proScenarios';
import type { DrillFilter, SituationDrill } from './types';

export const ALL_DRILLS: SituationDrill[] = [...BASE_SITUATIONS, ...PRO_SCENARIOS];

const PRO_DIFFICULTIES: Difficulty[] = ['advanced', 'immortal'];

export function drillsFor(filter: DrillFilter = {}): SituationDrill[] {
  return ALL_DRILLS.filter((drill) => {
    if (filter.position && drill.position !== filter.position) return false;
    if (filter.category && drill.category !== filter.category) return false;
    if (filter.difficulty && drill.difficulty !== filter.difficulty) return false;
    if (filter.module === 'pro' && !PRO_DIFFICULTIES.includes(drill.difficulty)) return false;
    if (
      filter.module === 'situation' &&
      !['beginner', 'intermediate'].includes(drill.difficulty)
    ) {
      return false;
    }
    return true;
  });
}

export function findDrill(id: string): SituationDrill | null {
  return ALL_DRILLS.find((drill) => drill.id === id) ?? null;
}

export function familyDrills(familyId: string): SituationDrill[] {
  return ALL_DRILLS.filter((drill) => drill.familyId === familyId);
}

/**
 * Repetition prefers a sibling variant the learner has not answered yet,
 * so a returned error is the same lesson in a different context.
 */
export function variantForFamily(
  familyId: string,
  attemptedDrillIds: string[] = [],
): SituationDrill | null {
  const family = familyDrills(familyId);
  if (family.length === 0) return null;
  return family.find((drill) => !attemptedDrillIds.includes(drill.id)) ?? family[0];
}

export type PickOptions = {
  filter?: DrillFilter;
  attemptedDrillIds?: string[];
  attemptedFamilyIds?: string[];
  rng?: () => number;
};

/**
 * Picks a drill, preferring unvisited families so a session does not repeat
 * the same lesson. Falls back to the whole pool when everything is visited.
 */
export function pickDrill(options: PickOptions = {}): SituationDrill | null {
  const rng = options.rng ?? Math.random;
  const pool = drillsFor(options.filter);
  if (pool.length === 0) return null;

  const attemptedFamilies = new Set(options.attemptedFamilyIds ?? []);
  const fresh = pool.filter((drill) => !attemptedFamilies.has(drill.familyId));
  const seenDrills = new Set(options.attemptedDrillIds ?? []);
  const freshDrills = fresh.filter((drill) => !seenDrills.has(drill.id));
  const source = freshDrills.length > 0 ? freshDrills : fresh.length > 0 ? fresh : pool;

  return source[Math.floor(rng() * source.length)] ?? source[0];
}

export function categoriesInPool(module: DrillModule): SkillCategory[] {
  const set = new Set<SkillCategory>();
  for (const drill of drillsFor({ module })) set.add(drill.category);
  return [...set];
}

export function positionsInPool(module: DrillModule): Position[] {
  const set = new Set<Position>();
  for (const drill of drillsFor({ module })) set.add(drill.position);
  return [...set];
}

export function drillCountByModule(module: DrillModule): number {
  return drillsFor({ module }).length;
}
