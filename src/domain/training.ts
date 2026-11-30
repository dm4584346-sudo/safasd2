import type { Position } from './types';

export type SkillCategory =
  | 'laning'
  | 'map_movement'
  | 'vision'
  | 'teamfight'
  | 'itemization'
  | 'draft'
  | 'economy'
  | 'timing'
  | 'positioning'
  | 'decision_making';

export type SkillCategoryMeta = {
  value: SkillCategory;
  label: string;
  short: string;
  description: string;
  accent: string;
};

export const SKILL_CATEGORIES: SkillCategoryMeta[] = [
  {
    value: 'laning',
    label: 'Laning',
    short: 'Lane',
    description: 'Trades, creep equilibrium, lane pressure and when to leave the lane.',
    accent: '#4C8DFF',
  },
  {
    value: 'map_movement',
    label: 'Map movement',
    short: 'Map',
    description: 'Rotations, tempo, side-lane pressure and reacting to information.',
    accent: '#3DDC97',
  },
  {
    value: 'vision',
    label: 'Vision',
    short: 'Vision',
    description: 'Ward placement, dewarding, smoke timing and information control.',
    accent: '#A78BFA',
  },
  {
    value: 'teamfight',
    label: 'Teamfight',
    short: 'Fights',
    description: 'Engage timing, target priority, cooldown tracking and fight shapes.',
    accent: '#EF4459',
  },
  {
    value: 'itemization',
    label: 'Itemization',
    short: 'Items',
    description: 'Purchase timing, counter-building and gold efficiency.',
    accent: '#F2C14E',
  },
  {
    value: 'draft',
    label: 'Draft',
    short: 'Draft',
    description: 'Counterpicks, synergy, lane matchups and win conditions.',
    accent: '#F97316',
  },
  {
    value: 'economy',
    label: 'Economy',
    short: 'Farm',
    description: 'Farm patterns, gold distribution, buyback and recovery plans.',
    accent: '#22D3EE',
  },
  {
    value: 'timing',
    label: 'Timing',
    short: 'Timing',
    description: 'Power spikes, minute windows, Roshan and item timings.',
    accent: '#C084FC',
  },
  {
    value: 'positioning',
    label: 'Positioning',
    short: 'Position',
    description: 'Standing where you can act without being initiated on.',
    accent: '#FB7185',
  },
  {
    value: 'decision_making',
    label: 'Decision making',
    short: 'Decisions',
    description: 'Trading objectives under uncertainty and committing to a plan.',
    accent: '#94A3B8',
  },
];

export const SKILL_CATEGORY_META: Record<SkillCategory, SkillCategoryMeta> = SKILL_CATEGORIES.reduce(
  (acc, item) => ({ ...acc, [item.value]: item }),
  {} as Record<SkillCategory, SkillCategoryMeta>,
);

export type Difficulty = 'beginner' | 'intermediate' | 'advanced' | 'immortal';

export type DifficultyMeta = {
  value: Difficulty;
  label: string;
  description: string;
};

export const DIFFICULTIES: DifficultyMeta[] = [
  {
    value: 'beginner',
    label: 'Beginner',
    description: 'Clear situations with one clean decision and generous information.',
  },
  {
    value: 'intermediate',
    label: 'Intermediate',
    description: 'Two viable lines of play; the score depends on the read and the risk.',
  },
  {
    value: 'advanced',
    label: 'Advanced',
    description: 'Incomplete information, tempo trades and coordination requirements.',
  },
  {
    value: 'immortal',
    label: 'Immortal',
    description: 'Tiny edges, sequencing and information asymmetry decide the answer.',
  },
];

export const DIFFICULTY_META: Record<Difficulty, DifficultyMeta> = DIFFICULTIES.reduce(
  (acc, item) => ({ ...acc, [item.value]: item }),
  {} as Record<Difficulty, DifficultyMeta>,
);

export type DrillModule = 'situation' | 'pro' | 'item' | 'draft' | 'review';

export const DRILL_MODULE_LABELS: Record<DrillModule, string> = {
  situation: 'Situation trainer',
  pro: 'Pro player mode',
  item: 'Item builder',
  draft: 'Draft trainer',
  review: 'Error repetition',
};

export type AttemptCriteria = {
  decision: number;
  context: number;
  risk: number;
  timing: number;
  teamplay: number;
  argumentation: number;
};

export type ScoreVerdict = 'strong' | 'acceptable' | 'weak' | 'mistake';

export type ScoreBreakdown = {
  total: number;
  verdict: ScoreVerdict;
  criteria: AttemptCriteria;
  matchedPoints: string[];
  missedPoints: string[];
  misconceptions: string[];
  feedback: string[];
  coachLine: string;
};

export type AttemptInput = {
  module: DrillModule;
  drillId: string;
  familyId: string;
  category: SkillCategory;
  difficulty: Difficulty;
  position: Position | null;
  heroName: string;
  optionId: string;
  optionLabel: string;
  argument: string;
  /** JSON snapshot of the generated question (item/draft), empty for drills. */
  context: string;
  score: number;
  verdict: ScoreVerdict;
  durationSeconds: number;
};

export type TrainingAttempt = AttemptInput & {
  id: number;
  createdAt: string;
};

export type RepetitionStatus = 'learning' | 'review' | 'mastered';

export type MistakeItem = {
  id: number;
  category: SkillCategory;
  familyId: string;
  sourceAttemptId: number | null;
  module: DrillModule;
  /** JSON snapshot used to rebuild the reviewed question. */
  context: string;
  ease: number;
  intervalDays: number;
  repetitions: number;
  lapses: number;
  dueAt: string;
  status: RepetitionStatus;
  lastScore: number;
  bestScore: number;
  createdAt: string;
  updatedAt: string;
};

export type CoachRole = 'coach' | 'player';

export type CoachMessageRecord = {
  id: number;
  role: CoachRole;
  text: string;
  context: string;
  createdAt: string;
};

export type CategoryPerformance = {
  category: SkillCategory;
  attempts: number;
  avgScore: number;
  accuracy: number;
  lastAttemptAt: string | null;
};

export type ModulePerformance = {
  module: DrillModule;
  attempts: number;
  avgScore: number;
};

export type DailyTrainingPoint = {
  date: string;
  attempts: number;
  avgScore: number;
  minutes: number;
};

export type MonthlyTrainingPoint = {
  label: string;
  attempts: number;
  avgScore: number;
};

export type TrainingDashboard = {
  totalAttempts: number;
  avgScore: number;
  accuracy: number;
  totalMinutes: number;
  categories: CategoryPerformance[];
  modules: ModulePerformance[];
  week: DailyTrainingPoint[];
  month: MonthlyTrainingPoint[];
  mistakes: {
    open: number;
    due: number;
    fixed: number;
    repeated: number;
  };
  strongest: CategoryPerformance | null;
  weakest: CategoryPerformance | null;
};

export const MODULE_SESSION_TITLE: Record<DrillModule, string> = {
  situation: 'Skill drills · Situations',
  pro: 'Skill drills · Pro scenarios',
  item: 'Skill drills · Item builder',
  draft: 'Skill drills · Draft',
  review: 'Skill drills · Repetition',
};
