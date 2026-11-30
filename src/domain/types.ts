export type Position = 'carry' | 'mid' | 'offlane' | 'soft_support' | 'hard_support';

export type TrainingBlockType =
  | 'theory'
  | 'mechanics'
  | 'ranked'
  | 'analysis'
  | 'situational'
  | 'review'
  | 'break';

export type SessionStatus = 'planned' | 'completed' | 'skipped';

export type MatchResult = 'win' | 'loss';

export type HeroCatalogEntry = {
  slug: string;
  name: string;
  positions: Position[];
  color: string;
};

export type UserProfile = {
  id: number;
  nickname: string;
  currentMmr: number;
  targetMmr: number;
  primaryPosition: Position;
  secondaryPosition: Position;
  tertiaryPosition: Position;
  weeklyHours: number;
  onboardingCompleted: boolean;
  createdAt: string;
  updatedAt: string;
};

export type HeroPoolEntry = {
  id: number;
  slug: string;
  name: string;
  position: Position | null;
  matches: number;
  wins: number;
  masteryLevel: number;
  strengths: string[];
  weaknesses: string[];
  accentColor: string;
  createdAt: string;
};

export type ScheduleBlock = {
  id: number;
  title: string;
  type: TrainingBlockType;
  startTime: string;
  durationMinutes: number;
  dayOfWeek: number | null;
  isBreak: boolean;
  sortOrder: number;
  active: boolean;
};

export type TrainingSession = {
  id: number;
  blockId: number | null;
  title: string;
  type: TrainingBlockType;
  date: string;
  status: SessionStatus;
  plannedMinutes: number;
  actualMinutes: number;
  notes: string;
  completedAt: string | null;
  createdAt: string;
};

export type MatchRecord = {
  id: number;
  heroId: number | null;
  heroName: string;
  position: Position | null;
  result: MatchResult;
  mmrBefore: number;
  mmrAfter: number;
  durationMinutes: number | null;
  notes: string;
  playedAt: string;
};

export type UserProgress = {
  date: string;
  mmr: number;
  matches: number;
  wins: number;
  trainingMinutes: number;
  sessionsCompleted: number;
  tasksCompleted: number;
  exercisesCompleted: number;
  streak: number;
  strengths: string[];
  weaknesses: string[];
};

export type TrainingStatistic = {
  date: string;
  sessionsPlanned: number;
  sessionsCompleted: number;
  minutesTrained: number;
  tasksCompleted: number;
  exercisesCompleted: number;
};

export type AppSettings = {
  restDays: number[];
  notificationsEnabled: boolean;
  targetMmr: number;
  mmrSnapshotsEnabled: boolean;
};

export const DEFAULT_SETTINGS: AppSettings = {
  restDays: [6],
  notificationsEnabled: false,
  targetMmr: 4000,
  mmrSnapshotsEnabled: true,
};

export type PositionMeta = {
  value: Position;
  label: string;
  short: string;
  description: string;
  number: number;
};

export const POSITIONS: PositionMeta[] = [
  { value: 'carry', label: 'Carry', short: 'P1', description: 'Safe lane · farm priority', number: 1 },
  { value: 'mid', label: 'Mid', short: 'P2', description: 'Mid lane · tempo', number: 2 },
  { value: 'offlane', label: 'Offlane', short: 'P3', description: 'Hard lane · initiator', number: 3 },
  {
    value: 'soft_support',
    label: 'Soft Support',
    short: 'P4',
    description: 'Roaming · playmaker',
    number: 4,
  },
  {
    value: 'hard_support',
    label: 'Hard Support',
    short: 'P5',
    description: 'Safe lane · vision & save',
    number: 5,
  },
];

export const POSITION_LABELS: Record<Position, string> = POSITIONS.reduce(
  (acc, item) => ({ ...acc, [item.value]: item.label }),
  {} as Record<Position, string>,
);

export const POSITION_SHORT: Record<Position, string> = POSITIONS.reduce(
  (acc, item) => ({ ...acc, [item.value]: item.short }),
  {} as Record<Position, string>,
);

export type TrainingBlockMeta = {
  type: TrainingBlockType;
  label: string;
  color: string;
  icon: string;
};

export const TRAINING_BLOCK_META: Record<TrainingBlockType, TrainingBlockMeta> = {
  theory: { type: 'theory', label: 'Theory', color: '#8B5CF6', icon: 'book-outline' },
  mechanics: { type: 'mechanics', label: 'Mechanics', color: '#4C8DFF', icon: 'flash-outline' },
  ranked: { type: 'ranked', label: 'Ranked', color: '#EF4459', icon: 'trophy-outline' },
  analysis: { type: 'analysis', label: 'Match Analysis', color: '#F2C14E', icon: 'search-outline' },
  situational: {
    type: 'situational',
    label: 'Situational',
    color: '#3DDC97',
    icon: 'git-branch-outline',
  },
  review: { type: 'review', label: 'Review', color: '#A78BFA', icon: 'reader-outline' },
  break: { type: 'break', label: 'Break', color: '#71718A', icon: 'pause-outline' },
};

export const EXERCISE_TYPES: TrainingBlockType[] = ['mechanics', 'situational', 'theory'];
