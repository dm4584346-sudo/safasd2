import { HERO_CATALOG, STARTER_HERO_SLUGS } from '@/domain/heroes';
import { todayISO } from '@/utils/date';

import type { SqlExecutor } from './executor';
import { heroPoolRepository } from './repositories/heroPoolRepository';
import { profileRepository, type ProfileInput } from './repositories/profileRepository';
import { progressRepository } from './repositories/progressRepository';
import { scheduleRepository } from './repositories/scheduleRepository';
import { settingsRepository } from './repositories/settingsRepository';

/** Seeds the two starter heroes with empty player statistics (no invented numbers). */
export async function seedStarterHeroes(exec: SqlExecutor): Promise<void> {
  for (const slug of STARTER_HERO_SLUGS) {
    const hero = HERO_CATALOG.find((entry) => entry.slug === slug);
    if (!hero) continue;
    const position = slug === 'chaos-knight' ? 'offlane' : 'soft_support';
    await heroPoolRepository.add(exec, {
      slug: hero.slug,
      name: hero.name,
      position,
      accentColor: hero.color,
    });
  }
}

/** First-run bootstrap: profile, starter hero pool, 6h plan, settings and day 0 progress. */
export async function bootstrapProfile(exec: SqlExecutor, input: ProfileInput): Promise<void> {
  await exec.withTransactionAsync(async () => {
    await profileRepository.create(exec, input);
    await settingsRepository.ensureDefaults(exec);
    await settingsRepository.set(exec, 'target_mmr', String(input.targetMmr));
    await seedStarterHeroes(exec);
    await scheduleRepository.ensureSeed(exec);
    await profileRepository.update(exec, { onboardingCompleted: true });
    await progressRepository.syncDay(exec, todayISO(), input.currentMmr);
  });
}
