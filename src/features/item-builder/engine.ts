import type { Position } from '@/domain/types';
import type { HeroTrait } from '@/features/heroes/traits';
import { lineupThreats, missingProfiles, profileFor } from '@/features/heroes/traits';
import { DATA_NOTICE, ITEMS, ITEM_MAP, ITEM_TIER_LABEL, type ItemDefinition } from './items';

export type ItemQuestion = {
  heroSlug: string;
  position: Position;
  enemies: string[];
  allies: string[];
  minute: number;
  owned: string[];
  gold: number;
};

export type ItemCandidate = {
  item: ItemDefinition;
  /** 0-10 relative strength for this exact context. */
  score: number;
  reasons: string[];
  solves: string[];
  tierNote: string;
  whenNot: string;
};

export type ItemAnswer = {
  candidates: ItemCandidate[];
  best: ItemCandidate | null;
  notice: string;
  threatSummary: string[];
  missingProfiles: string[];
  heroNote: string;
};

export type ItemPickResult = {
  rank: number | null;
  chosen: ItemCandidate | null;
  best: ItemCandidate | null;
  score: number;
  verdict: 'best' | 'good' | 'weak' | 'wrong';
  feedback: string[];
  alternatives: string[];
};

const TRAIT_LABELS: Partial<Record<HeroTrait, string>> = {
  physical: 'physical damage',
  magical: 'magic damage',
  pure: 'pure damage',
  burst: 'burst',
  sustained: 'sustained damage',
  durable: 'durability',
  hard_disable: 'hard control',
  silence: 'silence',
  slow: 'slows',
  mobility: 'mobility',
  blink: 'blink initiation',
  invis: 'invisibility',
  illusions: 'illusions',
  summons: 'summons',
  heal: 'healing',
  save: 'saves',
  shield: 'shields',
  teamfight: 'teamfight',
  initiation: 'initiation',
  counter_initiation: 'counter-initiation',
  push: 'push',
  lane_pressure: 'lane pressure',
  roam: 'roaming',
  scaling: 'scaling',
  early_game: 'early tempo',
  late_game: 'late game',
  long_range: 'long range',
  global: 'global presence',
  split_push: 'split push',
  farm_dependent: 'farm dependency',
  anti_heal: 'anti-heal',
  break: 'break',
};

export function traitLabel(trait: HeroTrait): string {
  return TRAIT_LABELS[trait] ?? trait.replace(/_/g, ' ');
}

function threatSummary(enemies: string[]): string[] {
  const counts = lineupThreats(enemies);
  return (Object.entries(counts) as [HeroTrait, number][])
    .filter(([, count]) => count > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([trait, count]) => `${traitLabel(trait)}${count > 1 ? ` ×${count}` : ''}`);
}

function scoreItem(item: ItemDefinition, question: ItemQuestion, enemyThreats: Partial<Record<HeroTrait, number>>): ItemCandidate {
  let raw = 0;
  const reasons: string[] = [];
  const solves: string[] = [];

  for (const trait of item.answers) {
    const count = enemyThreats[trait] ?? 0;
    if (count > 0) {
      raw += 2 + Math.min(2, count - 1);
      solves.push(traitLabel(trait));
    }
  }

  if (item.roles.length > 0 && !item.roles.includes(question.position)) {
    raw -= 2.5;
    reasons.push('Off-role purchase: the gold is usually better spent elsewhere on this position.');
  }

  if (question.minute <= 15) {
    if (item.tier === 'cheap') raw += 1.5;
    else if (item.tier === 'mid') raw += 0.5;
    else {
      raw -= 1.5;
      reasons.push('Too expensive for the current minute: it will arrive after the fights that matter.');
    }
  } else if (question.minute <= 28) {
    if (item.tier === 'mid') raw += 0.5;
  } else if (item.tier === 'high') {
    raw += 1;
  }

  if (question.gold < 1500) {
    if (item.tier === 'cheap') raw += 0.5;
    if (item.tier === 'high') {
      raw -= 2;
      reasons.push('Your gold is far from this purchase; a cheaper item changes the next fight instead.');
    }
  } else if (question.gold >= 3000 && item.tier === 'high') {
    raw += 0.5;
  }

  const ownedTags = new Set(
    question.owned.map((id) => ITEM_MAP[id]).filter(Boolean).flatMap((owned) => owned.tags),
  );
  if (item.tags.includes('aura') && ownedTags.has('aura')) {
    raw -= 0.5;
    reasons.push('You already own an aura item; a second aura can overlap in value.');
  }

  const allyThreats = lineupThreats(question.allies);
  if (item.tags.includes('save') && (allyThreats.save ?? 0) > 0) raw += 0.3;
  if (item.tags.includes('aura') && (allyThreats.teamfight ?? 0) > 0) raw += 0.5;

  const profile = profileFor(question.heroSlug);
  if (profile) {
    if (item.tags.includes('damage') && profile.traits.includes('physical')) raw += 0.5;
    if (item.tags.includes('mana') && ['mid', 'soft_support', 'hard_support'].includes(question.position)) raw += 0.3;
    if (item.tags.includes('initiation') && profile.traits.includes('initiation')) raw += 0.6;
  }

  if ((enemyThreats.heal ?? 0) > 0 && item.tags.includes('anti_heal')) raw += 1;
  if ((enemyThreats.invis ?? 0) > 0 && item.tags.includes('vision')) raw += 0.5;

  if (solves.length > 0) {
    reasons.unshift(`Answers ${solves.join(', ')} in the enemy lineup.`);
  } else if (item.answers.length > 0) {
    reasons.push('No enemy trait in this lineup is answered by this item — it is a generic purchase here.');
  } else {
    reasons.push('Generic role item; it does not answer a specific enemy threat.');
  }

  const score = Math.round(Math.max(0, Math.min(10, 4.5 + raw * 0.45)) * 10) / 10;

  return {
    item,
    score,
    reasons,
    solves,
    tierNote: ITEM_TIER_LABEL[item.tier],
    whenNot: item.whenNot,
  };
}

export function evaluateItems(question: ItemQuestion, limit = 8): ItemAnswer {
  const enemyThreats = lineupThreats(question.enemies);
  const owned = new Set(question.owned);
  const pool = ITEMS.filter((item) => !owned.has(item.id));

  const candidates = pool
    .map((item) => scoreItem(item, question, enemyThreats))
    .sort((a, b) => b.score - a.score || a.item.name.localeCompare(b.item.name))
    .slice(0, limit);

  const profile = profileFor(question.heroSlug);

  return {
    candidates,
    best: candidates[0] ?? null,
    notice: DATA_NOTICE,
    threatSummary: threatSummary(question.enemies),
    missingProfiles: missingProfiles(question.enemies),
    heroNote: profile?.note ?? 'No trait profile for this hero in the bundle; recommendations use role and enemy threats only.',
  };
}

const RANK_SCORE = [9.5, 7.5, 6.5, 5.5, 4.5];

export function evaluateItemPick(question: ItemQuestion, chosenId: string): ItemPickResult {
  const answer = evaluateItems(question, ITEMS.length);
  const ranked = answer.candidates;
  const index = ranked.findIndex((candidate) => candidate.item.id === chosenId);
  const chosen = index >= 0 ? ranked[index] : null;
  const best = answer.best;
  const rank = index >= 0 ? index + 1 : null;
  const score = rank ? (RANK_SCORE[Math.min(rank - 1, RANK_SCORE.length - 1)] ?? 4) : 3;
  const verdict = !rank ? 'wrong' : rank === 1 ? 'best' : rank <= 3 ? 'good' : score >= 4.5 ? 'weak' : 'wrong';

  const feedback: string[] = [];
  if (chosen) {
    feedback.push(`${chosen.item.name} — ${chosen.item.reason}`);
    feedback.push(...chosen.reasons);
    if (chosen.solves.length === 0) {
      feedback.push('This purchase does not answer the main threats in this lineup; it is a comfort buy.');
    }
  } else {
    feedback.push('That item is not in the catalogue or is already owned, so it cannot be evaluated.');
  }

  if (best && best.item.id !== chosenId) {
    feedback.push(
      `Stronger line here: ${best.item.name}. ${best.item.reason} ${best.reasons[0] ?? ''}`.trim(),
    );
  }

  if (chosen) feedback.push(`When this purchase is wrong: ${chosen.whenNot}`);

  const alternatives = answer.candidates
    .filter((candidate) => candidate.item.id !== chosenId)
    .slice(0, 3)
    .map((candidate) => `${candidate.item.name} (${candidate.score.toFixed(1)})`);

  return { rank, chosen, best, score, verdict, feedback, alternatives };
}
