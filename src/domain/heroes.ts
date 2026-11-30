import type { HeroCatalogEntry, Position } from './types';

/**
 * Reference catalogue of Dota 2 heroes used by the hero picker.
 * `positions` are suggested playable roles, not personal statistics.
 * Player-specific numbers (matches, winrate, mastery) always come from the database.
 */
export const HERO_CATALOG: HeroCatalogEntry[] = [
  { slug: 'chaos-knight', name: 'Chaos Knight', positions: ['carry', 'offlane'], color: '#C0392B' },
  { slug: 'skywrath-mage', name: 'Skywrath Mage', positions: ['soft_support', 'hard_support'], color: '#5B8DEF' },
  { slug: 'axe', name: 'Axe', positions: ['offlane'], color: '#B03A2E' },
  { slug: 'bristleback', name: 'Bristleback', positions: ['offlane', 'carry'], color: '#7D6608' },
  { slug: 'centaur-warrunner', name: 'Centaur Warrunner', positions: ['offlane'], color: '#A04000' },
  { slug: 'dark-seer', name: 'Dark Seer', positions: ['offlane'], color: '#6C3483' },
  { slug: 'doom', name: 'Doom', positions: ['offlane'], color: '#922B21' },
  { slug: 'dragon-knight', name: 'Dragon Knight', positions: ['offlane', 'mid'], color: '#CA6F1E' },
  { slug: 'legion-commander', name: 'Legion Commander', positions: ['offlane'], color: '#B9770E' },
  { slug: 'mars', name: 'Mars', positions: ['offlane'], color: '#C0392B' },
  { slug: 'magnus', name: 'Magnus', positions: ['offlane', 'mid'], color: '#8E44AD' },
  { slug: 'night-stalker', name: 'Night Stalker', positions: ['offlane'], color: '#283747' },
  { slug: 'primal-beast', name: 'Primal Beast', positions: ['offlane'], color: '#7E5109' },
  { slug: 'sand-king', name: 'Sand King', positions: ['offlane', 'soft_support'], color: '#D4AC0D' },
  { slug: 'slardar', name: 'Slardar', positions: ['offlane'], color: '#1F618D' },
  { slug: 'tidehunter', name: 'Tidehunter', positions: ['offlane'], color: '#148F77' },
  { slug: 'timbersaw', name: 'Timbersaw', positions: ['offlane'], color: '#229954' },
  { slug: 'underlord', name: 'Underlord', positions: ['offlane'], color: '#6E2C00' },
  { slug: 'dark-willow', name: 'Dark Willow', positions: ['soft_support', 'hard_support'], color: '#7D3C98' },
  { slug: 'earth-spirit', name: 'Earth Spirit', positions: ['soft_support'], color: '#7E5109' },
  { slug: 'earthshaker', name: 'Earthshaker', positions: ['hard_support', 'soft_support'], color: '#A0522D' },
  { slug: 'elder-titan', name: 'Elder Titan', positions: ['hard_support', 'soft_support'], color: '#1ABC9C' },
  { slug: 'hoodwink', name: 'Hoodwink', positions: ['soft_support'], color: '#A6ACAF' },
  { slug: 'keeper-of-the-light', name: 'Keeper of the Light', positions: ['hard_support'], color: '#F4D03F' },
  { slug: 'lion', name: 'Lion', positions: ['hard_support'], color: '#5DADE2' },
  { slug: 'marci', name: 'Marci', positions: ['soft_support', 'carry'], color: '#E67E22' },
  { slug: 'mirana', name: 'Mirana', positions: ['soft_support', 'carry'], color: '#5DADE2' },
  { slug: 'nyx-assassin', name: 'Nyx Assassin', positions: ['soft_support'], color: '#6C3483' },
  { slug: 'ogre-magi', name: 'Ogre Magi', positions: ['hard_support'], color: '#6E2C00' },
  { slug: 'phoenix', name: 'Phoenix', positions: ['hard_support'], color: '#E74C3C' },
  { slug: 'pudge', name: 'Pudge', positions: ['offlane', 'hard_support'], color: '#A93226' },
  { slug: 'rubick', name: 'Rubick', positions: ['soft_support', 'hard_support'], color: '#AF7AC5' },
  { slug: 'shadow-demon', name: 'Shadow Demon', positions: ['soft_support'], color: '#7D3C98' },
  { slug: 'shadow-shaman', name: 'Shadow Shaman', positions: ['hard_support'], color: '#A04000' },
  { slug: 'silencer', name: 'Silencer', positions: ['hard_support'], color: '#85929E' },
  { slug: 'snapfire', name: 'Snapfire', positions: ['soft_support', 'hard_support'], color: '#DC7633' },
  { slug: 'spirit-breaker', name: 'Spirit Breaker', positions: ['soft_support', 'offlane'], color: '#2E4053' },
  { slug: 'tusk', name: 'Tusk', positions: ['soft_support'], color: '#5DADE2' },
  { slug: 'undying', name: 'Undying', positions: ['hard_support', 'offlane'], color: '#52BE80' },
  { slug: 'vengeful-spirit', name: 'Vengeful Spirit', positions: ['hard_support', 'soft_support'], color: '#5B8DEF' },
  { slug: 'visage', name: 'Visage', positions: ['offlane', 'soft_support'], color: '#5F6A6A' },
  { slug: 'warlock', name: 'Warlock', positions: ['hard_support'], color: '#AF601A' },
  { slug: 'winter-wyvern', name: 'Winter Wyvern', positions: ['hard_support'], color: '#5DADE2' },
  { slug: 'witch-doctor', name: 'Witch Doctor', positions: ['hard_support'], color: '#E67E22' },
  { slug: 'abaddon', name: 'Abaddon', positions: ['hard_support', 'offlane'], color: '#7FB3D5' },
  { slug: 'bane', name: 'Bane', positions: ['hard_support'], color: '#4A235A' },
  { slug: 'beastmaster', name: 'Beastmaster', positions: ['offlane'], color: '#B7950B' },
  { slug: 'brewmaster', name: 'Brewmaster', positions: ['offlane'], color: '#A04000' },
  { slug: 'broodmother', name: 'Broodmother', positions: ['offlane', 'mid'], color: '#6E2C00' },
  { slug: 'chen', name: 'Chen', positions: ['hard_support'], color: '#D4AC0D' },
  { slug: 'clockwerk', name: 'Clockwerk', positions: ['offlane', 'soft_support'], color: '#B9770E' },
  { slug: 'dawnbreaker', name: 'Dawnbreaker', positions: ['offlane', 'hard_support'], color: '#F7DC6F' },
  { slug: 'enchantress', name: 'Enchantress', positions: ['soft_support'], color: '#82E0AA' },
  { slug: 'grimstroke', name: 'Grimstroke', positions: ['soft_support', 'hard_support'], color: '#4A235A' },
  { slug: 'huskar', name: 'Huskar', positions: ['mid', 'offlane'], color: '#C0392B' },
  { slug: 'io', name: 'Io', positions: ['hard_support'], color: '#F5B041' },
  { slug: 'jakiro', name: 'Jakiro', positions: ['hard_support'], color: '#48C9B0' },
  { slug: 'kunkka', name: 'Kunkka', positions: ['mid', 'offlane'], color: '#2E86C1' },
  { slug: 'lich', name: 'Lich', positions: ['hard_support'], color: '#5499C7' },
  { slug: 'lina', name: 'Lina', positions: ['mid', 'soft_support'], color: '#E74C3C' },
  { slug: 'morphling', name: 'Morphling', positions: ['carry', 'mid'], color: '#3498DB' },
  { slug: 'natures-prophet', name: "Nature's Prophet", positions: ['offlane', 'carry'], color: '#52BE80' },
  { slug: 'omniknight', name: 'Omniknight', positions: ['hard_support', 'offlane'], color: '#F7DC6F' },
  { slug: 'oracle', name: 'Oracle', positions: ['hard_support'], color: '#A9CCE3' },
  { slug: 'pangolier', name: 'Pangolier', positions: ['offlane', 'mid'], color: '#F39C12' },
  { slug: 'phantom-assassin', name: 'Phantom Assassin', positions: ['carry'], color: '#8E44AD' },
  { slug: 'puck', name: 'Puck', positions: ['mid'], color: '#AF7AC5' },
  { slug: 'queen-of-pain', name: 'Queen of Pain', positions: ['mid'], color: '#C39BD3' },
  { slug: 'razor', name: 'Razor', positions: ['mid', 'offlane'], color: '#5D6D7E' },
  { slug: 'slark', name: 'Slark', positions: ['carry'], color: '#1B4F72' },
  { slug: 'spectre', name: 'Spectre', positions: ['carry'], color: '#4A235A' },
  { slug: 'storm-spirit', name: 'Storm Spirit', positions: ['mid'], color: '#2E86C1' },
  { slug: 'sven', name: 'Sven', positions: ['carry', 'offlane'], color: '#2471A3' },
  { slug: 'templar-assassin', name: 'Templar Assassin', positions: ['mid', 'carry'], color: '#AF7AC5' },
  { slug: 'terrorblade', name: 'Terrorblade', positions: ['carry'], color: '#922B21' },
  { slug: 'tiny', name: 'Tiny', positions: ['mid', 'offlane'], color: '#85929E' },
  { slug: 'ursa', name: 'Ursa', positions: ['carry', 'offlane'], color: '#6E2C00' },
  { slug: 'void-spirit', name: 'Void Spirit', positions: ['mid', 'offlane'], color: '#7D3C98' },
  { slug: 'windranger', name: 'Windranger', positions: ['mid', 'soft_support'], color: '#52BE80' },
  { slug: 'zeus', name: 'Zeus', positions: ['mid', 'hard_support'], color: '#F4D03F' },
];

export const STARTER_HERO_SLUGS = ['chaos-knight', 'skywrath-mage'];

export function findHero(slug: string): HeroCatalogEntry | undefined {
  return HERO_CATALOG.find((hero) => hero.slug === slug);
}

export function heroesForPosition(position: Position | null): HeroCatalogEntry[] {
  if (!position) return HERO_CATALOG;
  return HERO_CATALOG.filter((hero) => hero.positions.includes(position));
}
