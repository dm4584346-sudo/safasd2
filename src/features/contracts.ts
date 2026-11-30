import type { HeroPoolEntry, MatchRecord, Position, ScheduleBlock, TrainingSession, TrainingStatistic } from '@/domain/types';

/**
 * Contracts for phase 2/3 modules. Nothing here talks to the network yet —
 * implementations get injected into the app through these interfaces so the
 * phase 1 UI and database layer stay untouched.
 */

export type CoachContext = {
  profile: { nickname: string; currentMmr: number; targetMmr: number; positions: Position[] };
  heroPool: HeroPoolEntry[];
  recentSessions: TrainingSession[];
  recentMatches: MatchRecord[];
  weeklyStatistics: TrainingStatistic[];
  plan: ScheduleBlock[];
};

export type CoachMessage = {
  role: 'user' | 'coach';
  content: string;
  createdAt: string;
};

export type CoachReply = {
  message: CoachMessage;
  followUps: string[];
  source: 'on-device' | 'remote';
};

export interface AiCoachService {
  readonly available: boolean;
  ask(context: CoachContext, question: string): Promise<CoachReply>;
}

export type DrillKind = 'lane' | 'teamfight' | 'draft' | 'itemization' | 'map';

export type SituationDrill = {
  id: string;
  kind: DrillKind;
  prompt: string;
  options: { id: string; label: string; correct: boolean; explanation: string }[];
  difficulty: 1 | 2 | 3;
  heroSlug?: string;
};

export interface SituationTrainerService {
  nextDrill(context: CoachContext, kind?: DrillKind): Promise<SituationDrill>;
  submit(drillId: string, optionId: string): Promise<{ correct: boolean; explanation: string }>;
}

export type ItemSuggestion = {
  itemId: string;
  name: string;
  reason: string;
  timing: string;
};

export interface ItemBuilderService {
  suggest(input: {
    heroSlug: string;
    role: Position;
    enemyHeroSlugs: string[];
    minute: number;
  }): Promise<ItemSuggestion[]>;
}

export type DraftRecommendation = {
  heroSlug: string;
  score: number;
  reasons: string[];
};

export interface DraftTrainerService {
  recommend(input: {
    allies: string[];
    enemies: string[];
    bans: string[];
    role: Position;
  }): Promise<DraftRecommendation[]>;
}

export type ReplayHighlight = {
  timestampSeconds: number;
  kind: 'death' | 'objective' | 'teamfight' | 'farm';
  summary: string;
  suggestion: string;
};

export interface ReplayAnalyzerService {
  analyze(input: { matchId: string; heroSlug: string; durationSeconds: number }): Promise<{
    highlights: ReplayHighlight[];
    summary: string;
  }>;
}

export type RemoteMatch = {
  id: string;
  heroId: number;
  result: 'win' | 'loss';
  startedAt: string;
  durationSeconds: number;
  mmrDelta: number | null;
};

export interface MatchDataProvider {
  readonly id: 'opendota' | 'manual';
  fetchRecentMatches(accountId: string): Promise<RemoteMatch[]>;
}
