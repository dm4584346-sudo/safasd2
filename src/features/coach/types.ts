import type { Difficulty, DrillModule, SkillCategory } from '@/domain/training';
import type { Position } from '@/domain/types';

export type OptionQuality = 'best' | 'solid' | 'risky' | 'wrong';

export type DrillOption = {
  id: string;
  label: string;
  quality: OptionQuality;
  /** Quality of the decision itself in this exact context (0-10). */
  score: number;
  /** Why the option is good or bad — shown after answering. */
  reasoning: string;
  /** What usually happens next in a real game. */
  consequence: string;
  /** Per-criterion read of the option, used for the score breakdown. */
  read: number;
  risk: number;
  timing: number;
  teamplay: number;
};

export type ArgumentPoint = {
  label: string;
  /** Lowercase fragments; a match counts as covering the point. */
  patterns: string[];
};

export type ArgumentTrap = {
  label: string;
  patterns: string[];
  penalty: number;
};

export type SituationDrill = {
  id: string;
  /** Scenario family — variants share a family so repetition can swap them. */
  familyId: string;
  title: string;
  category: SkillCategory;
  difficulty: Difficulty;
  position: Position;
  minute: number;
  level: number;
  heroName: string;
  heroSlug: string;
  allies: string[];
  enemies: string[];
  items: string[];
  gold: number;
  teamState: string;
  mapState: string;
  objective: string;
  prompt: string;
  options: DrillOption[];
  keyPoints: ArgumentPoint[];
  traps: ArgumentTrap[];
  /** Strict coach comment shown after the answer. */
  coachNote: string;
};

export type DrillFilter = {
  module?: DrillModule;
  position?: Position | null;
  category?: SkillCategory | null;
  difficulty?: Difficulty | null;
};
