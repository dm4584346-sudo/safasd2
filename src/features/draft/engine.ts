import type { HeroCatalogEntry, Position } from '@/domain/types';
import { HERO_CATALOG } from '@/domain/heroes';
import type { HeroTrait } from '@/features/heroes/traits';
import { profileFor, profiledHeroesForPosition } from '@/features/heroes/traits';
import { traitLabel } from '@/features/item-builder/engine';

export type DraftQuestion = {
  position: Position;
  enemies: string[];
  allies: string[];
  candidate: string;
};

export type DraftEvaluation = {
  score: number;
  verdict: 'strong' | 'playable' | 'risky' | 'bad';
  answered: string[];
  exposed: string[];
  synergy: string[];
  weaknesses: string[];
  winConditions: string[];
  laneNote: string;
  narrative: string;
};

export const DRAFT_NOTICE =
  'Draft analysis is a bundled kit/role heuristic, not current-patch win-rate data. Hero stats and matchups change with balance patches; verify them in the client and with current sources.';

const COUNTER_TRAITS: Partial<Record<HeroTrait, HeroTrait[]>> = {
  physical: ['durable', 'heal', 'save'],
  magical: ['save', 'durable', 'silence'],
  pure: ['durable', 'heal'],
  burst: ['save', 'durable', 'shield'],
  sustained: ['save', 'heal', 'teamfight'],
  durable: ['sustained', 'physical', 'anti_heal'],
  hard_disable: ['save', 'mobility', 'blink'],
  silence: ['save', 'mobility', 'teamfight'],
  slow: ['mobility', 'save'],
  mobility: ['hard_disable', 'slow'],
  blink: ['hard_disable', 'counter_initiation'],
  invis: ['teamfight', 'global', 'burst'],
  illusions: ['teamfight', 'sustained', 'push'],
  summons: ['teamfight', 'sustained', 'burst'],
  heal: ['burst', 'anti_heal'],
  save: ['burst', 'anti_heal'],
  shield: ['burst', 'sustained'],
  teamfight: ['counter_initiation', 'split_push', 'save'],
  initiation: ['counter_initiation', 'save', 'durable'],
  counter_initiation: ['split_push', 'long_range'],
  push: ['teamfight', 'save', 'push'],
  lane_pressure: ['lane_pressure', 'durable', 'heal'],
  roam: ['durable', 'save'],
  scaling: ['early_game', 'push', 'lane_pressure'],
  early_game: ['durable', 'save', 'scaling'],
  late_game: ['early_game', 'push', 'split_push'],
  long_range: ['mobility', 'initiation', 'blink'],
  global: ['durable', 'save'],
  split_push: ['global', 'mobility', 'push'],
  farm_dependent: ['lane_pressure', 'roam', 'push'],
};

const SYNERGY_PAIRS: [HeroTrait, HeroTrait, string][] = [
  ['initiation', 'burst', 'initiation sets up burst'],
  ['initiation', 'teamfight', 'initiation starts the teamfight'],
  ['hard_disable', 'burst', 'control holds the target for burst'],
  ['save', 'durable', 'saves keep the frontliner alive'],
  ['save', 'scaling', 'saves protect the scaling carry'],
  ['heal', 'durable', 'healing sustains the frontline'],
  ['push', 'push', 'double push takes structures fast'],
  ['lane_pressure', 'lane_pressure', 'two strong lanes create early tempo'],
  ['teamfight', 'teamfight', 'stacked teamfight tools win 5v5'],
  ['silence', 'burst', 'silence enables the burst window'],
  ['summons', 'push', 'summons convert into objectives'],
  ['counter_initiation', 'teamfight', 'counter-initiation wins the fight after the dive'],
];

function unique<T>(values: T[]): T[] {
  return [...new Set(values)];
}

function rollHeroes(position: Position, exclude: string[], rng: () => number, count: number): string[] {
  const pool = profiledHeroesForPosition(position).filter((hero) => !exclude.includes(hero.slug));
  const picks: string[] = [];
  while (picks.length < count && pool.length > 0) {
    const index = Math.floor(rng() * pool.length);
    picks.push(pool[index].slug);
    pool.splice(index, 1);
  }
  return picks;
}

export type GeneratedDraft = {
  enemies: string[];
  allies: string[];
};

const ENEMY_ROLES: Position[] = ['carry', 'mid', 'offlane', 'soft_support', 'hard_support'];

/**
 * Builds a legal-ish enemy lineup (one hero per role) plus four allies,
 * all from heroes with trait profiles so the analysis is grounded.
 */
export function generateDraft(position: Position, rng: () => number = Math.random): GeneratedDraft {
  const used: string[] = [];
  const enemies: string[] = [];
  for (const role of ENEMY_ROLES) {
    const options = profiledHeroesForPosition(role).filter(
      (hero) => !used.includes(hero.slug) && hero.positions.length > 0,
    );
    if (options.length === 0) continue;
    const pick = options[Math.floor(rng() * options.length)];
    enemies.push(pick.slug);
    used.push(pick.slug);
  }

  const allyRoles = ENEMY_ROLES.filter((role) => role !== position);
  const allies: string[] = [];
  for (const role of allyRoles) {
    const options = profiledHeroesForPosition(role).filter(
      (hero) => !used.includes(hero.slug) && !allies.includes(hero.slug),
    );
    if (options.length === 0) continue;
    const pick = options[Math.floor(rng() * options.length)];
    allies.push(pick.slug);
    used.push(pick.slug);
  }

  return { enemies, allies };
}

export function heroName(slug: string): string {
  return HERO_CATALOG.find((hero) => hero.slug === slug)?.name ?? slug;
}

export function evaluateDraft(question: DraftQuestion): DraftEvaluation {
  const candidate = profileFor(question.candidate);
  const candidateCatalog = HERO_CATALOG.find((hero) => hero.slug === question.candidate);

  if (!candidate || !candidateCatalog) {
    return {
      score: 0,
      verdict: 'bad',
      answered: [],
      exposed: [],
      synergy: [],
      weaknesses: ['No kit profile for this hero in the bundle, so the pick cannot be evaluated honestly.'],
      winConditions: [],
      laneNote: 'No lane data available for this hero.',
      narrative: 'This hero is not covered by the bundled draft profiles.',
    };
  }

  const enemyProfiles = question.enemies
    .map((slug) => profileFor(slug))
    .filter((profile): profile is NonNullable<ReturnType<typeof profileFor>> => Boolean(profile));
  const allyProfiles = question.allies
    .map((slug) => profileFor(slug))
    .filter((profile): profile is NonNullable<ReturnType<typeof profileFor>> => Boolean(profile));

  const enemyTraits = unique(enemyProfiles.flatMap((profile) => profile.traits));
  const candidateTraits = new Set(candidate.traits);

  const answered: string[] = [];
  const exposed: string[] = [];
  for (const trait of enemyTraits) {
    const answers = COUNTER_TRAITS[trait] ?? [];
    if (answers.some((answer) => candidateTraits.has(answer))) answered.push(traitLabel(trait));
    else exposed.push(traitLabel(trait));
  }

  const synergy: string[] = [];
  for (const ally of allyProfiles) {
    for (const [a, b, note] of SYNERGY_PAIRS) {
      if (
        (candidateTraits.has(a) && ally.traits.includes(b)) ||
        (candidateTraits.has(b) && ally.traits.includes(a))
      ) {
        synergy.push(`${heroName(ally.slug)}: ${note}`);
      }
    }
  }

  const roleFit = candidateCatalog.positions.includes(question.position);
  const structuralWeakness: string[] = [];
  if (candidateTraits.has('farm_dependent') && !candidateTraits.has('lane_pressure')) {
    structuralWeakness.push('Needs space and items; the pick does not create early pressure by itself.');
  }
  if (!candidateTraits.has('save') && !candidateTraits.has('durable') && !candidateTraits.has('counter_initiation')) {
    structuralWeakness.push('Fragile to a committed dive: no built-in save, durability or counter-initiation.');
  }
  if (
    question.position === 'offlane' &&
    !candidateTraits.has('durable') &&
    !candidateTraits.has('lane_pressure') &&
    !candidateTraits.has('initiation')
  ) {
    structuralWeakness.push('Does not fill the offlane job: no frontline, lane pressure or initiation.');
  }
  if (
    (question.position === 'soft_support' || question.position === 'hard_support') &&
    !candidateTraits.has('save') &&
    !candidateTraits.has('heal') &&
    !candidateTraits.has('hard_disable') &&
    !candidateTraits.has('roam')
  ) {
    structuralWeakness.push('Does not fill the support job: no save, control or roam pressure.');
  }

  const uniqueSynergy = unique(synergy).slice(0, 4);
  const uniqueAnswered = unique(answered);
  const uniqueExposed = unique(exposed);

  let score = 5.2;
  score += uniqueAnswered.length * 0.55;
  score -= uniqueExposed.length * 0.4;
  score += uniqueSynergy.length * 0.5;
  if (!roleFit) score -= 2;
  score -= structuralWeakness.length * 0.5;

  const winConditions: string[] = [];
  if (candidateTraits.has('push') || candidateTraits.has('summons')) {
    winConditions.push('Convert early kills into structures; the pick takes objectives, not just fights.');
  }
  if (candidateTraits.has('teamfight') || candidateTraits.has('counter_initiation')) {
    winConditions.push('Group and take 5v5 fights around objectives where your teamfight tools are ready.');
  }
  if (candidateTraits.has('split_push') || candidateTraits.has('global')) {
    winConditions.push('Stretch the map: force rotations on one side and join the team on the other.');
  }
  if (candidateTraits.has('late_game') || candidateTraits.has('farm_dependent')) {
    winConditions.push('Play for item timings; avoid even fights until your carry has the core build.');
  }
  if (candidateTraits.has('early_game') || candidateTraits.has('lane_pressure')) {
    winConditions.push('Win the early map before the enemy scaling comes online.');
  }
  if (winConditions.length === 0) {
    winConditions.push('Play around your strongest cooldowns and force fights when they are ready.');
  }

  const laneNote = buildLaneNote(question.position, question.enemies, candidateTraits);

  const verdict: DraftEvaluation['verdict'] =
    score >= 8 ? 'strong' : score >= 6.5 ? 'playable' : score >= 5 ? 'risky' : 'bad';

  const narrative = [
    `Against this lineup, ${candidate.note}`,
    uniqueAnswered.length > 0
      ? `It answers ${uniqueAnswered.join(', ')}.`
      : 'It does not directly answer the main enemy threats.',
    uniqueExposed.length > 0
      ? `It leaves ${uniqueExposed.slice(0, 4).join(', ')} unanswered, so the draft must cover that elsewhere.`
      : 'The enemy threats are covered on paper.',
    roleFit ? 'The role fit is natural.' : 'The role fit is off: this hero is normally played elsewhere.',
    candidate.weakness,
  ].join(' ');

  return {
    score: Math.round(Math.max(0, Math.min(10, score)) * 10) / 10,
    verdict,
    answered: uniqueAnswered,
    exposed: uniqueExposed,
    synergy: uniqueSynergy,
    weaknesses: [candidate.weakness, ...structuralWeakness],
    winConditions: winConditions.slice(0, 3),
    laneNote,
    narrative,
  };
}

function buildLaneNote(position: Position, enemies: string[], candidateTraits: Set<HeroTrait>): string {
  const laneOpponents =
    position === 'offlane'
      ? enemies.filter((slug) => {
          const profile = profileFor(slug);
          const catalog = HERO_CATALOG.find((hero) => hero.slug === slug);
          return Boolean(profile && catalog?.positions.includes('carry'));
        })
      : position === 'carry'
        ? enemies.filter((slug) => {
            const profile = profileFor(slug);
            const catalog = HERO_CATALOG.find((hero) => hero.slug === slug);
            return Boolean(profile && catalog?.positions.includes('offlane'));
          })
        : [];

  if (laneOpponents.length === 0) {
    return 'Lane matchup is not modelled for this position; the analysis is about the mid and late game.';
  }

  const strongLane = candidateTraits.has('lane_pressure') || candidateTraits.has('durable');
  const names = laneOpponents.map(heroName).join(', ');
  return strongLane
    ? `You can hold the lane against ${names}: the kit has sustain or lane pressure, but a lost early trade still costs you the timing.`
    : `The lane against ${names} is a real risk: this kit has no built-in lane pressure or durability, so it needs support help or a swap.`;
}

export function suggestHeroes(position: Position, enemies: string[], allies: string[], limit = 3) {
  const pool = profiledHeroesForPosition(position);
  const scored = pool
    .map((hero) => ({
      hero,
      evaluation: evaluateDraft({ position, enemies, allies, candidate: hero.slug }),
    }))
    .sort((a, b) => b.evaluation.score - a.evaluation.score);
  return scored.slice(0, limit);
}

export function randomHero(rng: () => number = Math.random): HeroCatalogEntry {
  return HERO_CATALOG[Math.floor(rng() * HERO_CATALOG.length)];
}
