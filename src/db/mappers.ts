import type {
  HeroPoolEntry,
  MatchRecord,
  Position,
  ScheduleBlock,
  SessionStatus,
  TrainingBlockType,
  TrainingSession,
  TrainingStatistic,
  UserProfile,
  UserProgress,
} from '@/domain/types';

export type ProfileRow = {
  id: number;
  nickname: string;
  current_mmr: number;
  target_mmr: number;
  primary_position: string;
  secondary_position: string;
  tertiary_position: string;
  weekly_hours: number;
  onboarding_completed: number;
  created_at: string;
  updated_at: string;
};

export type HeroRow = {
  id: number;
  slug: string;
  name: string;
  position: string | null;
  matches: number;
  wins: number;
  mastery_level: number;
  strengths: string;
  weaknesses: string;
  accent_color: string;
  created_at: string;
};

export type ScheduleRow = {
  id: number;
  title: string;
  type: string;
  start_time: string;
  duration_minutes: number;
  day_of_week: number | null;
  is_break: number;
  sort_order: number;
  active: number;
  created_at: string;
};

export type SessionRow = {
  id: number;
  block_id: number | null;
  title: string;
  type: string;
  date: string;
  status: string;
  planned_minutes: number;
  actual_minutes: number;
  notes: string;
  completed_at: string | null;
  created_at: string;
};

export type MatchRow = {
  id: number;
  hero_id: number | null;
  hero_name: string;
  position: string | null;
  result: string;
  mmr_before: number;
  mmr_after: number;
  duration_minutes: number | null;
  notes: string;
  played_at: string;
  created_at: string;
};

export type ProgressRow = {
  date: string;
  mmr: number;
  matches: number;
  wins: number;
  training_minutes: number;
  sessions_completed: number;
  tasks_completed: number;
  exercises_completed: number;
  streak: number;
  strengths: string;
  weaknesses: string;
  updated_at: string;
};

export type StatisticRow = {
  date: string;
  sessions_planned: number;
  sessions_completed: number;
  minutes_trained: number;
  tasks_completed: number;
  exercises_completed: number;
  updated_at: string;
};

export function parseStringArray(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === 'string');
  } catch {
    return [];
  }
}

export function isPosition(value: string | null | undefined): value is Position {
  return (
    value === 'carry' ||
    value === 'mid' ||
    value === 'offlane' ||
    value === 'soft_support' ||
    value === 'hard_support'
  );
}

export function toProfile(row: ProfileRow): UserProfile {
  return {
    id: row.id,
    nickname: row.nickname,
    currentMmr: row.current_mmr,
    targetMmr: row.target_mmr,
    primaryPosition: isPosition(row.primary_position) ? row.primary_position : 'offlane',
    secondaryPosition: isPosition(row.secondary_position) ? row.secondary_position : 'soft_support',
    tertiaryPosition: isPosition(row.tertiary_position) ? row.tertiary_position : 'hard_support',
    weeklyHours: row.weekly_hours,
    onboardingCompleted: row.onboarding_completed === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function toHero(row: HeroRow): HeroPoolEntry {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    position: isPosition(row.position) ? row.position : null,
    matches: row.matches,
    wins: row.wins,
    masteryLevel: row.mastery_level,
    strengths: parseStringArray(row.strengths),
    weaknesses: parseStringArray(row.weaknesses),
    accentColor: row.accent_color,
    createdAt: row.created_at,
  };
}

export function toScheduleBlock(row: ScheduleRow): ScheduleBlock {
  return {
    id: row.id,
    title: row.title,
    type: row.type as TrainingBlockType,
    startTime: row.start_time,
    durationMinutes: row.duration_minutes,
    dayOfWeek: row.day_of_week,
    isBreak: row.is_break === 1,
    sortOrder: row.sort_order,
    active: row.active === 1,
  };
}

export function toSession(row: SessionRow): TrainingSession {
  return {
    id: row.id,
    blockId: row.block_id,
    title: row.title,
    type: row.type as TrainingBlockType,
    date: row.date,
    status: row.status as SessionStatus,
    plannedMinutes: row.planned_minutes,
    actualMinutes: row.actual_minutes,
    notes: row.notes,
    completedAt: row.completed_at,
    createdAt: row.created_at,
  };
}

export function toMatch(row: MatchRow): MatchRecord {
  return {
    id: row.id,
    heroId: row.hero_id,
    heroName: row.hero_name,
    position: isPosition(row.position) ? row.position : null,
    result: row.result === 'win' ? 'win' : 'loss',
    mmrBefore: row.mmr_before,
    mmrAfter: row.mmr_after,
    durationMinutes: row.duration_minutes,
    notes: row.notes,
    playedAt: row.played_at,
  };
}

export function toProgress(row: ProgressRow): UserProgress {
  return {
    date: row.date,
    mmr: row.mmr,
    matches: row.matches,
    wins: row.wins,
    trainingMinutes: row.training_minutes,
    sessionsCompleted: row.sessions_completed,
    tasksCompleted: row.tasks_completed,
    exercisesCompleted: row.exercises_completed,
    streak: row.streak,
    strengths: parseStringArray(row.strengths),
    weaknesses: parseStringArray(row.weaknesses),
  };
}

export function toStatistic(row: StatisticRow): TrainingStatistic {
  return {
    date: row.date,
    sessionsPlanned: row.sessions_planned,
    sessionsCompleted: row.sessions_completed,
    minutesTrained: row.minutes_trained,
    tasksCompleted: row.tasks_completed,
    exercisesCompleted: row.exercises_completed,
  };
}

export function nowTimestamp(): string {
  const now = new Date();
  const pad = (value: number) => `${value}`.padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(
    now.getHours(),
  )}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
}
