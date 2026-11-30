import type { HeroCatalogEntry, Position } from '@/domain/types';
import { HERO_CATALOG } from '@/domain/heroes';

export type HeroTrait =
  | 'physical'
  | 'magical'
  | 'pure'
  | 'burst'
  | 'sustained'
  | 'durable'
  | 'hard_disable'
  | 'silence'
  | 'slow'
  | 'mobility'
  | 'blink'
  | 'invis'
  | 'illusions'
  | 'summons'
  | 'heal'
  | 'save'
  | 'shield'
  | 'teamfight'
  | 'initiation'
  | 'counter_initiation'
  | 'push'
  | 'lane_pressure'
  | 'roam'
  | 'scaling'
  | 'early_game'
  | 'late_game'
  | 'long_range'
  | 'global'
  | 'split_push'
  | 'farm_dependent'
  | 'anti_heal'
  | 'break';

export type HeroProfile = {
  slug: string;
  traits: HeroTrait[];
  /** How the hero wants to win, used by the draft explanation. */
  note: string;
  /** Honest limitation of the hero, not a patch-specific claim. */
  weakness: string;
};

/**
 * Trait profiles are role/kit descriptions, deliberately not patch numbers.
 * They drive the item and draft heuristics; the app never presents them as
 * win rates or current-patch statistics.
 */
export const HERO_PROFILES: HeroProfile[] = [
  { slug: 'chaos-knight', traits: ['physical', 'burst', 'durable', 'initiation', 'illusions', 'early_game'], note: 'Presses a single target with illusions and Armlet tempo.', weakness: 'Falls off without a clean early objective and is kited by slows.' },
  { slug: 'skywrath-mage', traits: ['magical', 'burst', 'silence', 'long_range', 'roam'], note: 'Deletes one hero from range and silences the response.', weakness: 'Fragile to jumps and does not push or farm waves.' },
  { slug: 'axe', traits: ['physical', 'durable', 'hard_disable', 'initiation', 'counter_initiation'], note: 'Blink Call turns one mistake into a fight, and Helix punishes melee carry focus.', weakness: 'Needs Blink and BKB; kites badly without them and is weak to break.' },
  { slug: 'bristleback', traits: ['physical', 'durable', 'sustained', 'lane_pressure', 'early_game'], note: 'Wins long fights in open space where Quill Spray stacks.', weakness: 'Break, anti-heal and kiting remove his whole plan.' },
  { slug: 'centaur-warrunner', traits: ['physical', 'durable', 'hard_disable', 'initiation', 'teamfight', 'global'], note: 'Frontline that starts fights and answers dives globally.', weakness: 'Magic burst before Pipe and heroes that ignore his body.' },
  { slug: 'dark-seer', traits: ['magical', 'sustained', 'initiation', 'illusions', 'teamfight', 'lane_pressure'], note: 'Turns enemy stats and positioning into your damage.', weakness: 'Needs Blink timing and is punished if he loses lane levels.' },
  { slug: 'doom', traits: ['pure', 'durable', 'hard_disable', 'initiation', 'anti_heal', 'break'], note: 'Removes one hero from the fight entirely.', weakness: 'Cooldown-dependent; linkens and kiting waste his initiation.' },
  { slug: 'dragon-knight', traits: ['magical', 'physical', 'durable', 'push', 'lane_pressure', 'sustained'], note: 'Takes towers with dragon form and tanks the response.', weakness: 'Low mobility and his damage falls off late.' },
  { slug: 'legion-commander', traits: ['physical', 'durable', 'hard_disable', 'initiation', 'burst', 'scaling'], note: 'Snowballs through duels and becomes unkillable with damage.', weakness: 'A failed duel loses the game and she is kited without Blink.' },
  { slug: 'mars', traits: ['physical', 'durable', 'hard_disable', 'initiation', 'counter_initiation', 'teamfight'], note: 'Arena controls the fight shape and isolates the backline.', weakness: 'Arena is a trap if his team cannot follow and he is weak to BKB carries.' },
  { slug: 'magnus', traits: ['magical', 'hard_disable', 'initiation', 'counter_initiation', 'teamfight', 'save'], note: 'One Reverse Polarity decides fights and Empower accelerates a carry.', weakness: 'Blink-dependent and useless when RP misses.' },
  { slug: 'night-stalker', traits: ['physical', 'durable', 'silence', 'slow', 'initiation', 'early_game'], note: 'Owns the map at night and finds isolated supports.', weakness: 'Falls off in the day and has no wave clear.' },
  { slug: 'primal-beast', traits: ['physical', 'durable', 'hard_disable', 'initiation', 'teamfight'], note: 'Runs through formations and displaces the backline.', weakness: 'Kited by slows and punished by break.' },
  { slug: 'sand-king', traits: ['magical', 'burst', 'initiation', 'teamfight', 'lane_pressure'], note: 'Blink Epicenter starts fights and Sand Storm controls space.', weakness: 'Dies before the channel landing without BKB.' },
  { slug: 'slardar', traits: ['physical', 'durable', 'hard_disable', 'initiation', 'invis', 'anti_heal'], note: 'Blink stun plus Corrosive Haze enables physical damage and finds invis heroes.', weakness: 'Needs BKB and falls off when the enemy kites.' },
  { slug: 'tidehunter', traits: ['physical', 'durable', 'hard_disable', 'counter_initiation', 'teamfight', 'lane_pressure'], note: 'Ravage defines the best teamfight in the game.', weakness: 'Ravage cooldown is his whole threat window.' },
  { slug: 'timbersaw', traits: ['pure', 'durable', 'sustained', 'mobility', 'lane_pressure'], note: 'Punishes melee lineups and out-tanks physical damage.', weakness: 'Silence, anti-heal and magic burst remove him.' },
  { slug: 'underlord', traits: ['magical', 'durable', 'lane_pressure', 'teamfight', 'global', 'push'], note: 'Controls waves and turns enemy damage into a fight disadvantage.', weakness: 'Low mobility; a lost lane means a passive game.' },
  { slug: 'dark-willow', traits: ['magical', 'burst', 'hard_disable', 'save', 'roam', 'long_range'], note: 'Long-range control and burst from safe positions.', weakness: 'Fragile once reached and needs setup for the big stun.' },
  { slug: 'earth-spirit', traits: ['magical', 'hard_disable', 'mobility', 'roam', 'save', 'initiation'], note: 'Early tempo through stuns, silence and saves.', weakness: 'Falls off without early kills and is hard to execute.' },
  { slug: 'earthshaker', traits: ['magical', 'burst', 'hard_disable', 'initiation', 'counter_initiation', 'teamfight'], note: 'Echo Slam punishes grouped teams and Fissure controls chokepoints.', weakness: 'Needs Blink and a grouped enemy; weak when forced apart.' },
  { slug: 'elder-titan', traits: ['magical', 'durable', 'initiation', 'teamfight', 'counter_initiation'], note: 'Sleep and Natural Order set up magic burst for the whole team.', weakness: 'Low solo impact and needs coordinated follow-up.' },
  { slug: 'hoodwink', traits: ['physical', 'burst', 'hard_disable', 'mobility', 'long_range', 'roam'], note: 'Picks off from trees with Bushwhack and Sharpshooter.', weakness: 'Fragile in open fights and low teamfight presence.' },
  { slug: 'keeper-of-the-light', traits: ['magical', 'burst', 'push', 'save', 'global', 'lane_pressure'], note: 'Accelerates the team with mana and controls waves from range.', weakness: 'No hard disable and dies to jumps.' },
  { slug: 'lion', traits: ['magical', 'burst', 'hard_disable', 'anti_heal', 'roam'], note: 'Instant Hex + Finger removes a hero from the fight.', weakness: 'Fragile and cooldown-dependent after the combo.' },
  { slug: 'marci', traits: ['physical', 'durable', 'hard_disable', 'initiation', 'save', 'mobility'], note: 'Displaces a target into her team and can save an ally.', weakness: 'Melee and kited; needs Blink or setup.' },
  { slug: 'mirana', traits: ['physical', 'magical', 'mobility', 'roam', 'long_range', 'global'], note: 'Creates picks with Arrow and enables rotations with Moonlight Shadow.', weakness: 'Low durability and unreliable without a setup.' },
  { slug: 'nyx-assassin', traits: ['magical', 'burst', 'invis', 'hard_disable', 'roam', 'initiation'], note: 'Punishes isolated heroes and fragile casters from invisibility.', weakness: 'Falls off when the enemy groups and buys detection.' },
  { slug: 'ogre-magi', traits: ['magical', 'durable', 'burst', 'hard_disable', 'lane_pressure', 'save'], note: 'Early lane dominance and a huge buff for a carry.', weakness: 'Low mobility and random ultimate; dies to kiting.' },
  { slug: 'phoenix', traits: ['magical', 'teamfight', 'initiation', 'sustained', 'anti_heal', 'save'], note: 'Supernova forces fights and punishes grouped damage.', weakness: 'Dies to burst before the egg and to anti-heal.' },
  { slug: 'pudge', traits: ['pure', 'durable', 'hard_disable', 'initiation', 'roam', 'anti_heal'], note: 'Hook creates numbers advantages from vision.', weakness: 'Misses define the game; low mobility.' },
  { slug: 'rubick', traits: ['magical', 'hard_disable', 'save', 'long_range', 'counter_initiation'], note: 'Steals the spells that define the enemy fight.', weakness: 'Needs the enemy to cast first and is fragile.' },
  { slug: 'shadow-demon', traits: ['magical', 'burst', 'hard_disable', 'save', 'illusions', 'teamfight'], note: 'Punishes commitment with Disruption and amplifies damage.', weakness: 'Low mobility and needs follow-up damage.' },
  { slug: 'shadow-shaman', traits: ['magical', 'hard_disable', 'burst', 'push', 'roam'], note: 'Long disable chain plus wards that take structures.', weakness: 'Fragile and dies to jumps before casting.' },
  { slug: 'silencer', traits: ['magical', 'silence', 'long_range', 'teamfight', 'counter_initiation'], note: 'Global silence removes the enemy teamfight response.', weakness: 'No mobility and weak to Blink initiation.' },
  { slug: 'snapfire', traits: ['magical', 'burst', 'hard_disable', 'save', 'roam', 'lane_pressure'], note: 'Cookie, Scatterblast and Mortimer control fights from range.', weakness: 'Fragile once reached and needs positioning.' },
  { slug: 'spirit-breaker', traits: ['physical', 'durable', 'hard_disable', 'global', 'initiation', 'roam'], note: 'Global charge creates numbers advantages and disruption.', weakness: 'Predictable path and kited by mobility.' },
  { slug: 'tusk', traits: ['physical', 'hard_disable', 'initiation', 'save', 'mobility', 'roam'], note: 'Snowball and Kick enable picks and protect allies.', weakness: 'Falls off without a core following him.' },
  { slug: 'undying', traits: ['magical', 'durable', 'sustained', 'anti_heal', 'lane_pressure', 'teamfight'], note: 'Lane dominance and a teamfight-decaying aura.', weakness: 'Low mobility; easy to ignore in fights.' },
  { slug: 'vengeful-spirit', traits: ['physical', 'hard_disable', 'save', 'global', 'teamfight', 'roam'], note: 'Swap saves the carry or starts a pick, and the aura buffs damage.', weakness: 'Short range and dies in the initiation.' },
  { slug: 'visage', traits: ['physical', 'durable', 'push', 'summons', 'burst', 'lane_pressure'], note: 'Familiars take objectives and burst heroes globally.', weakness: 'Killed familiars remove most of his value.' },
  { slug: 'warlock', traits: ['magical', 'teamfight', 'counter_initiation', 'heal', 'lane_pressure', 'save'], note: 'Fatal Bonds and Golem decide 5v5 fights.', weakness: 'Slow and useless when the ult is down.' },
  { slug: 'winter-wyvern', traits: ['magical', 'hard_disable', 'save', 'counter_initiation', 'long_range', 'teamfight'], note: 'Curse and Cold Embrace punish physical focus.', weakness: 'Long cooldowns and fragile positioning.' },
  { slug: 'witch-doctor', traits: ['magical', 'burst', 'hard_disable', 'heal', 'teamfight', 'lane_pressure'], note: 'Maledict and Death Ward delete grouped heroes.', weakness: 'Channel is interrupted; fragile.' },
  { slug: 'abaddon', traits: ['physical', 'durable', 'save', 'heal', 'lane_pressure', 'counter_initiation'], note: 'Shield removes control and heals through burst.', weakness: 'Low damage and kited by mobility.' },
  { slug: 'bane', traits: ['magical', 'hard_disable', 'save', 'counter_initiation', 'teamfight'], note: 'Nightmare and Fiend\u2019s Grip remove two heroes from a fight.', weakness: 'Channels are interrupted and he is fragile.' },
  { slug: 'beastmaster', traits: ['physical', 'durable', 'hard_disable', 'summons', 'push', 'lane_pressure', 'initiation'], note: 'Summons and Roar create pressure and pick-offs.', weakness: 'Falls off late and needs team follow-up.' },
  { slug: 'brewmaster', traits: ['physical', 'durable', 'hard_disable', 'initiation', 'teamfight', 'sustained'], note: 'Split and Cyclone control isolated targets.', weakness: 'Needs Blink and timing; weak when the split is handled.' },
  { slug: 'broodmother', traits: ['physical', 'durable', 'summons', 'push', 'lane_pressure', 'invis'], note: 'Owns one side of the map and forces rotations.', weakness: 'One lost lane removes her whole game plan.' },
  { slug: 'chen', traits: ['magical', 'summons', 'push', 'heal', 'global', 'early_game'], note: 'Converts early creeps into structures and pressure.', weakness: 'Falls off sharply and dies to wave clear.' },
  { slug: 'clockwerk', traits: ['magical', 'physical', 'durable', 'hard_disable', 'initiation', 'roam'], note: 'Hook and Cogs isolate a hero from his team.', weakness: 'Kited outside Cogs and needs follow-up.' },
  { slug: 'dawnbreaker', traits: ['physical', 'durable', 'heal', 'global', 'initiation', 'teamfight'], note: 'Global heal and hammer turn dives into teamfights.', weakness: 'Low solo damage and easy to kite.' },
  { slug: 'enchantress', traits: ['physical', 'magical', 'summons', 'push', 'lane_pressure', 'early_game'], note: 'Strong early pressure and objective conversion.', weakness: 'Falls off without an early lead; fragile.' },
  { slug: 'grimstroke', traits: ['magical', 'burst', 'silence', 'hard_disable', 'long_range', 'teamfight'], note: 'Ink and Soulbind multiply single-target damage.', weakness: 'Fragile and needs the team to follow.' },
  { slug: 'huskar', traits: ['physical', 'durable', 'sustained', 'lane_pressure', 'early_game', 'heal'], note: 'Snowballs mid game and punishes magic damage.', weakness: 'Anti-heal, break and physical burst end him.' },
  { slug: 'io', traits: ['magical', 'heal', 'save', 'global', 'teamfight'], note: 'Relocates the carry and overheals through fights.', weakness: 'No damage and dies with the tethered partner.' },
  { slug: 'jakiro', traits: ['magical', 'sustained', 'push', 'long_range', 'lane_pressure', 'teamfight'], note: 'Ice Path and Macropyre control chokepoints and towers.', weakness: 'Slow and dies to jumps.' },
  { slug: 'kunkka', traits: ['physical', 'durable', 'hard_disable', 'initiation', 'teamfight', 'lane_pressure'], note: 'Torrent and Ghostship control teamfights and waves.', weakness: 'Relies on landing skillshots; kited.' },
  { slug: 'lich', traits: ['magical', 'burst', 'slow', 'lane_pressure', 'teamfight', 'save'], note: 'Lane dominance and a bouncing ultimate in grouped fights.', weakness: 'Fragile and low mobility.' },
  { slug: 'lina', traits: ['magical', 'burst', 'long_range', 'lane_pressure', 'push'], note: 'Huge single-target burst and wave clear from range.', weakness: 'Fragile to jumps and BKB carries.' },
  { slug: 'morphling', traits: ['physical', 'magical', 'mobility', 'save', 'scaling', 'late_game', 'farm_dependent'], note: 'Unkillable carry with attribute shifting and burst.', weakness: 'Needs items; silence and burst punish the shift.' },
  { slug: 'natures-prophet', traits: ['physical', 'summons', 'push', 'global', 'split_push', 'lane_pressure'], note: 'Global pressure and summon-based structures.', weakness: 'Fragile in fights and low teamfight impact.' },
  { slug: 'omniknight', traits: ['physical', 'durable', 'heal', 'save', 'counter_initiation', 'lane_pressure'], note: 'Immunity and heals make the carry impossible to burst.', weakness: 'Low damage and weak to kiting.' },
  { slug: 'oracle', traits: ['magical', 'save', 'heal', 'burst', 'long_range', 'counter_initiation'], note: 'Keeps a carry alive through any burst and purges control.', weakness: 'Fragile and cooldown-dependent.' },
  { slug: 'pangolier', traits: ['physical', 'durable', 'hard_disable', 'initiation', 'mobility', 'teamfight'], note: 'Rolling Thunder controls fights and creates space.', weakness: 'Needs Blink and a good angle; kited when grounded.' },
  { slug: 'phantom-assassin', traits: ['physical', 'burst', 'mobility', 'scaling', 'late_game', 'farm_dependent'], note: 'Bursts isolated heroes and scales into a carry.', weakness: 'Needs farm; magic damage and break remove her.' },
  { slug: 'puck', traits: ['magical', 'burst', 'silence', 'mobility', 'initiation', 'teamfight'], note: 'Dream Coil and Orb create fight control from safety.', weakness: 'Low durability and needs follow-up damage.' },
  { slug: 'queen-of-pain', traits: ['magical', 'burst', 'mobility', 'lane_pressure', 'long_range'], note: 'Wins lane and bursts from blink range.', weakness: 'Falls off late and dies to control.' },
  { slug: 'razor', traits: ['physical', 'durable', 'sustained', 'lane_pressure', 'teamfight'], note: 'Static Link drains the carry\u2019s damage in fights.', weakness: 'Kited and countered by burst magic.' },
  { slug: 'slark', traits: ['physical', 'burst', 'mobility', 'invis', 'scaling', 'farm_dependent'], note: 'Snowballs off pick-offs and dodges control.', weakness: 'Teamfight without stacks is weak; detection and AoE hurt.' },
  { slug: 'spectre', traits: ['physical', 'durable', 'scaling', 'late_game', 'global', 'farm_dependent'], note: 'Global presence and late-game dispersion damage.', weakness: 'Slow start; needs items and map space.' },
  { slug: 'storm-spirit', traits: ['magical', 'burst', 'mobility', 'initiation', 'scaling'], note: 'Mobility-based burst that picks off backline.', weakness: 'Silence and mana drain end him.' },
  { slug: 'sven', traits: ['physical', 'durable', 'burst', 'teamfight', 'scaling', 'farm_dependent'], note: 'Cleave and stun win fights and farm fast.', weakness: 'Kited without Blink; BKB-dependent.' },
  { slug: 'templar-assassin', traits: ['physical', 'burst', 'push', 'scaling', 'farm_dependent'], note: 'Meld and Psi Blades burst heroes and structures.', weakness: 'Fragile and punished by detection and AoE.' },
  { slug: 'terrorblade', traits: ['physical', 'illusions', 'push', 'scaling', 'late_game', 'farm_dependent'], note: 'Illusion pressure and huge single-target damage late.', weakness: 'Needs space; AoE and early pressure hurt.' },
  { slug: 'tiny', traits: ['physical', 'magical', 'burst', 'hard_disable', 'initiation', 'push'], note: 'Avalanche + Toss burst and tower damage.', weakness: 'Mana-hungry and kited without Blink.' },
  { slug: 'ursa', traits: ['physical', 'durable', 'burst', 'lane_pressure', 'early_game', 'sustained'], note: 'Enrage makes him unkillable while he shreds a target.', weakness: 'Kited by slows; needs a gap closer.' },
  { slug: 'void-spirit', traits: ['magical', 'burst', 'mobility', 'initiation', 'teamfight'], note: 'Remnants create angles and burst from safety.', weakness: 'Low durability and cooldown-dependent.' },
  { slug: 'windranger', traits: ['physical', 'burst', 'hard_disable', 'mobility', 'long_range', 'roam'], note: 'Shackle + Focus Fire deletes a single hero.', weakness: 'Fragile and useless when the shackle misses.' },
  { slug: 'zeus', traits: ['magical', 'burst', 'long_range', 'global', 'lane_pressure'], note: 'Global damage and vision, huge magic burst.', weakness: 'No escape and dies instantly to jumps.' },
  { slug: 'faceless-void', traits: ['physical', 'durable', 'hard_disable', 'initiation', 'teamfight', 'scaling'], note: 'Chronosphere decides fights and scales into a carry.', weakness: 'Chrono misses lose fights; needs farm.' },
  { slug: 'enigma', traits: ['magical', 'hard_disable', 'initiation', 'teamfight', 'summons', 'push'], note: 'Black Hole removes a team from the fight.', weakness: 'Cooldown-dependent and fragile without BKB.' },
  { slug: 'invoker', traits: ['magical', 'burst', 'hard_disable', 'long_range', 'teamfight', 'lane_pressure'], note: 'Flexible spell kit that controls fights from range.', weakness: 'Needs levels and a safe position.' },
  { slug: 'wraith-king', traits: ['physical', 'durable', 'hard_disable', 'sustained', 'teamfight', 'scaling'], note: 'Reincarnation makes him a reliable frontliner.', weakness: 'Kited and mana-burned; low mobility.' },
  { slug: 'anti-mage', traits: ['physical', 'mobility', 'scaling', 'late_game', 'farm_dependent', 'split_push'], note: 'Out-farms and out-scales, punishing casters with Mana Void.', weakness: 'Weak early; needs space and farm.' },
  { slug: 'medusa', traits: ['physical', 'durable', 'teamfight', 'scaling', 'late_game', 'farm_dependent'], note: 'Split Shot and Stone Gaze win late 5v5 fights.', weakness: 'Extremely farm-dependent and slow to come online.' },
  { slug: 'juggernaut', traits: ['physical', 'burst', 'save', 'lane_pressure', 'scaling'], note: 'Blade Fury spin and Omnislash burst with immunity.', weakness: 'Kited after spin; needs farm.' },
  { slug: 'drow-ranger', traits: ['physical', 'long_range', 'push', 'scaling', 'farm_dependent'], note: 'Marksmanship turns ranged team into a damage engine.', weakness: 'Fragile to jumps and gap closers.' },
  { slug: 'gyrocopter', traits: ['physical', 'magical', 'teamfight', 'sustained', 'scaling', 'farm_dependent'], note: 'AoE damage in fights and global presence.', weakness: 'Needs protection; weak to burst.' },
];

export const HERO_PROFILE_MAP: Record<string, HeroProfile> = HERO_PROFILES.reduce(
  (acc, profile) => ({ ...acc, [profile.slug]: profile }),
  {} as Record<string, HeroProfile>,
);

export function profileFor(slug: string): HeroProfile | null {
  return HERO_PROFILE_MAP[slug] ?? null;
}

export function heroBySlug(slug: string): HeroCatalogEntry | undefined {
  return HERO_CATALOG.find((hero) => hero.slug === slug);
}

export function profiledHeroesForPosition(position: Position | null): HeroCatalogEntry[] {
  return HERO_CATALOG.filter(
    (hero) => Boolean(HERO_PROFILE_MAP[hero.slug]) && (!position || hero.positions.includes(position)),
  );
}

/**
 * Aggregates a lineup into the threats an item has to answer. Counts are
 * capped so a five-magic lineup does not distort the scale.
 */
export function lineupThreats(slugs: string[]) {
  const counts: Partial<Record<HeroTrait, number>> = {};
  for (const slug of slugs) {
    const profile = profileFor(slug);
    if (!profile) continue;
    for (const trait of profile.traits) {
      counts[trait] = (counts[trait] ?? 0) + 1;
    }
  }
  return counts;
}

export function missingProfiles(slugs: string[]): string[] {
  return slugs.filter((slug) => !HERO_PROFILE_MAP[slug]);
}
