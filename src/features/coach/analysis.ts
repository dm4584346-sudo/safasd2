import type { DrillModule, SkillCategory, TrainingDashboard } from '@/domain/training';
import { SKILL_CATEGORY_META } from '@/domain/training';

export type TrainingRecommendation = {
  module: DrillModule;
  title: string;
  reason: string;
  category: SkillCategory | null;
};

const CATEGORY_MODULE: Record<SkillCategory, DrillModule> = {
  laning: 'situation',
  map_movement: 'situation',
  vision: 'situation',
  teamfight: 'situation',
  itemization: 'item',
  draft: 'draft',
  economy: 'situation',
  timing: 'situation',
  positioning: 'situation',
  decision_making: 'situation',
};

/**
 * Turns the training dashboard into one concrete next action. The order is:
 * overdue errors first, then the weakest category with enough evidence,
 * then a balanced session.
 */
export function recommendNext(
  dashboard: TrainingDashboard,
  options: { itemsEnabled?: boolean; draftEnabled?: boolean } = {},
): TrainingRecommendation {
  if (dashboard.mistakes.due > 0) {
    return {
      module: 'review',
      category: dashboard.weakest?.category ?? null,
      title: `Review ${dashboard.mistakes.due} overdue mistake${dashboard.mistakes.due === 1 ? '' : 's'}`,
      reason:
        'These scenarios were answered incorrectly and are due for repetition. Clearing the queue is the fastest way to turn a known error into a habit.',
    };
  }

  const weakest = dashboard.weakest;
  if (weakest && weakest.attempts >= 2 && weakest.avgScore < 7) {
    let module = CATEGORY_MODULE[weakest.category];
    if (module === 'item' && options.itemsEnabled === false) module = 'situation';
    if (module === 'draft' && options.draftEnabled === false) module = 'situation';
    const meta = SKILL_CATEGORY_META[weakest.category];
    return {
      module,
      category: weakest.category,
      title: `Train ${meta.label.toLowerCase()}`,
      reason: `Your average in ${meta.label.toLowerCase()} is ${weakest.avgScore.toFixed(
        1,
      )}/10 across ${weakest.attempts} attempts. That is the weakest category with enough evidence to act on.`,
    };
  }

  if (dashboard.mistakes.open > 0) {
    return {
      module: 'review',
      category: null,
      title: 'Work through the repetition queue',
      reason: `${dashboard.mistakes.open} scenario${
        dashboard.mistakes.open === 1 ? ' is' : 's are'
      } still open. Finishing them keeps older lessons from decaying.`,
    };
  }

  return {
    module: 'situation',
    category: null,
    title: 'Run a mixed situation session',
    reason:
      'Not enough attempts yet to name a weak category. Three mixed scenarios will give the coach a real signal instead of a guess.',
  };
}

export type WeaknessSignal = {
  category: SkillCategory;
  attempts: number;
  avgScore: number;
  reason: string;
};

/** Categories that repeat in the mistake queue and keep scoring low. */
export function weaknessSignals(dashboard: TrainingDashboard, limit = 3): WeaknessSignal[] {
  return dashboard.categories
    .filter((category) => category.attempts >= 2 && category.avgScore < 7)
    .sort((a, b) => a.avgScore - b.avgScore)
    .slice(0, limit)
    .map((category) => ({
      category: category.category,
      attempts: category.attempts,
      avgScore: category.avgScore,
      reason: `${SKILL_CATEGORY_META[category.category].label}: ${category.avgScore.toFixed(
        1,
      )}/10 over ${category.attempts} attempts (${Math.round(category.accuracy * 100)}% at 7+).`,
    }));
}

export function strengthsOf(dashboard: TrainingDashboard, limit = 2) {
  return dashboard.categories
    .filter((category) => category.attempts >= 2 && category.avgScore >= 7)
    .sort((a, b) => b.avgScore - a.avgScore)
    .slice(0, limit);
}
