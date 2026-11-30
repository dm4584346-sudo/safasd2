import type {
  CoachMessageRecord,
  CoachRole,
  Difficulty,
  DrillModule,
  MistakeItem,
  RepetitionStatus,
  ScoreVerdict,
  SkillCategory,
  TrainingAttempt,
} from '@/domain/training';
import type { Position } from '@/domain/types';

const POSITIONS: Position[] = ['carry', 'mid', 'offlane', 'soft_support', 'hard_support'];

export type AttemptRow = {
  id: number;
  module: string;
  drill_id: string;
  family_id: string;
  category: string;
  difficulty: string;
  position: string | null;
  hero_name: string;
  option_id: string;
  option_label: string;
  argument: string;
  context: string;
  score: number;
  verdict: string;
  duration_seconds: number;
  created_at: string;
};

export type MistakeRow = {
  id: number;
  category: string;
  family_id: string;
  source_attempt_id: number | null;
  module: string;
  context: string;
  ease: number;
  interval_days: number;
  repetitions: number;
  lapses: number;
  due_at: string;
  status: string;
  last_score: number;
  best_score: number;
  created_at: string;
  updated_at: string;
};

export type CoachMessageRow = {
  id: number;
  role: string;
  text: string;
  context: string;
  created_at: string;
};

export function toAttempt(row: AttemptRow): TrainingAttempt {
  return {
    id: row.id,
    module: row.module as DrillModule,
    drillId: row.drill_id,
    familyId: row.family_id,
    category: row.category as SkillCategory,
    difficulty: row.difficulty as Difficulty,
    position: POSITIONS.includes(row.position as Position) ? (row.position as Position) : null,
    heroName: row.hero_name,
    optionId: row.option_id,
    optionLabel: row.option_label,
    argument: row.argument,
    context: row.context ?? '',
    score: row.score,
    verdict: row.verdict as ScoreVerdict,
    durationSeconds: row.duration_seconds,
    createdAt: row.created_at,
  };
}

export function toMistake(row: MistakeRow): MistakeItem {
  return {
    id: row.id,
    category: row.category as SkillCategory,
    familyId: row.family_id,
    sourceAttemptId: row.source_attempt_id,
    module: row.module as DrillModule,
    context: row.context ?? '{}',
    ease: row.ease,
    intervalDays: row.interval_days,
    repetitions: row.repetitions,
    lapses: row.lapses,
    dueAt: row.due_at,
    status: row.status as RepetitionStatus,
    lastScore: row.last_score,
    bestScore: row.best_score,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function toCoachMessage(row: CoachMessageRow): CoachMessageRecord {
  return {
    id: row.id,
    role: row.role === 'coach' ? 'coach' : ('player' as CoachRole),
    text: row.text,
    context: row.context,
    createdAt: row.created_at,
  };
}
