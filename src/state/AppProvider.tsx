import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react';

import { getDatabase } from '@/db';
import type { SqlExecutor } from '@/db/executor';
import { bootstrapProfile } from '@/db/seed';
import type { MatchInput } from '@/db/repositories/matchesRepository';
import type { ProfileInput } from '@/db/repositories/profileRepository';
import type { BlockInput } from '@/db/repositories/scheduleRepository';
import {
  heroPoolRepository,
  matchesRepository,
  profileRepository,
  progressRepository,
  scheduleRepository,
  sessionsRepository,
  settingsRepository,
} from '@/db/repositories';
import { findHero } from '@/domain/heroes';
import { computeStreak } from '@/domain/analytics';
import type {
  AppSettings,
  HeroPoolEntry,
  MatchRecord,
  Position,
  ScheduleBlock,
  TrainingSession,
  TrainingStatistic,
  UserProfile,
  UserProgress,
} from '@/domain/types';
import { DEFAULT_SETTINGS } from '@/domain/types';
import { todayISO, weekdayIndex } from '@/utils/date';

export type AppData = {
  profile: UserProfile | null;
  heroes: HeroPoolEntry[];
  schedule: ScheduleBlock[];
  todayPlan: TrainingSession[];
  recentSessions: TrainingSession[];
  matches: MatchRecord[];
  progress: UserProgress[];
  statistics: TrainingStatistic[];
  settings: AppSettings;
  totals: {
    matches: number;
    wins: number;
    trainingMinutes: number;
    sessionsCompleted: number;
    tasksCompleted: number;
  };
  streak: number;
  isRestDay: boolean;
  today: string;
};

export type MatchFormInput = {
  heroId: number | null;
  result: 'win' | 'loss';
  deltaMmr: number;
  position: Position | null;
  durationMinutes: number | null;
  notes: string;
};

export type AppActions = {
  completeOnboarding: (input: ProfileInput) => Promise<void>;
  saveProfile: (patch: Partial<ProfileInput>) => Promise<void>;
  addHero: (slug: string, position: Position | null) => Promise<void>;
  updateHero: (
    id: number,
    patch: Partial<Pick<HeroPoolEntry, 'position' | 'masteryLevel' | 'strengths' | 'weaknesses' | 'matches' | 'wins'>>,
  ) => Promise<void>;
  removeHero: (id: number) => Promise<void>;
  setSessionStatus: (sessionId: number, completed: boolean) => Promise<void>;
  logMatch: (input: MatchFormInput) => Promise<void>;
  addBlock: (input: Omit<BlockInput, 'sortOrder'>) => Promise<void>;
  updateBlock: (id: number, patch: Partial<Pick<ScheduleBlock, 'title' | 'durationMinutes' | 'startTime'>>) => Promise<void>;
  removeBlock: (id: number) => Promise<void>;
  toggleRestDay: (day: number) => Promise<void>;
  setFocusAreas: (areas: { strengths?: string[]; weaknesses?: string[] }) => Promise<void>;
  forceTodayPlan: () => Promise<void>;
};

type AppContextValue = {
  ready: boolean;
  error: string | null;
  data: AppData;
  actions: AppActions;
  refresh: () => Promise<void>;
};

const EMPTY_DATA: AppData = {
  profile: null,
  heroes: [],
  schedule: [],
  todayPlan: [],
  recentSessions: [],
  matches: [],
  progress: [],
  statistics: [],
  settings: DEFAULT_SETTINGS,
  totals: { matches: 0, wins: 0, trainingMinutes: 0, sessionsCompleted: 0, tasksCompleted: 0 },
  streak: 0,
  isRestDay: false,
  today: todayISO(),
};

const AppContext = createContext<AppContextValue | null>(null);

async function rebuildTodayPlan(exec: SqlExecutor, force: boolean): Promise<void> {
  const date = todayISO();
  const settings = await settingsRepository.get(exec);
  const isRest = settings.restDays.includes(weekdayIndex());

  if (isRest && !force) {
    const existing = await sessionsRepository.listForDate(exec, date);
    if (existing.length === 0) return;
  }

  const blocks = await scheduleRepository.list(exec, { dayOfWeek: weekdayIndex() });
  await sessionsRepository.syncPlan(
    exec,
    date,
    blocks.filter((block) => block.active),
  );
}

async function loadData(exec: SqlExecutor): Promise<AppData> {
  const today = todayISO();
  const profile = await profileRepository.get(exec);
  const settings = await settingsRepository.get(exec);
  const isRestDay = settings.restDays.includes(weekdayIndex());

  if (profile && profile.onboardingCompleted) {
    await rebuildTodayPlan(exec, false);
    await progressRepository.syncDay(exec, today, profile.currentMmr);
  }

  const [heroes, schedule, todayPlan, recentSessions, matches, progress, statistics, totals, completedDates] =
    await Promise.all([
      heroPoolRepository.list(exec),
      scheduleRepository.list(exec),
      sessionsRepository.listForDate(exec, today),
      sessionsRepository.listRecent(exec, 30),
      matchesRepository.list(exec, 30),
      progressRepository.list(exec, 30),
      progressRepository.listStatistics(exec, 30),
      progressRepository.totals(exec),
      sessionsRepository.completedDates(exec),
    ]);

  return {
    profile,
    heroes,
    schedule,
    todayPlan,
    recentSessions,
    matches,
    progress,
    statistics,
    settings,
    totals,
    streak: computeStreak(completedDates, today),
    isRestDay,
    today,
  };
}

export function AppProvider({ children }: PropsWithChildren) {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<AppData>(EMPTY_DATA);
  const execRef = useRef<SqlExecutor | null>(null);
  const dataRef = useRef<AppData>(EMPTY_DATA);

  dataRef.current = data;

  const refresh = useCallback(async () => {
    if (!execRef.current) return;
    const next = await loadData(execRef.current);
    dataRef.current = next;
    setData(next);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { exec } = await getDatabase();
        if (cancelled) return;
        execRef.current = exec;
        const next = await loadData(exec);
        if (cancelled) return;
        dataRef.current = next;
        setData(next);
        setReady(true);
      } catch (cause) {
        if (cancelled) return;
        setError(cause instanceof Error ? cause.message : 'Database initialisation failed');
        setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const actions = useMemo<AppActions>(() => {
    const withExec = async (task: (exec: SqlExecutor) => Promise<void>) => {
      const exec = execRef.current;
      if (!exec) throw new Error('Database is not ready');
      await task(exec);
      await refresh();
    };

    const resyncToday = async (exec: SqlExecutor) => {
      const profile = dataRef.current.profile;
      await rebuildTodayPlan(exec, true);
      if (profile) await progressRepository.syncDay(exec, todayISO(), profile.currentMmr);
    };

    return {
      async completeOnboarding(input) {
        await withExec(async (exec) => {
          await bootstrapProfile(exec, input);
        });
      },

      async saveProfile(patch) {
        await withExec(async (exec) => {
          const updated = await profileRepository.update(exec, patch);
          await settingsRepository.set(exec, 'target_mmr', String(updated.targetMmr));
          await progressRepository.syncDay(exec, todayISO(), updated.currentMmr);
        });
      },

      async addHero(slug, position) {
        await withExec(async (exec) => {
          const catalogHero = findHero(slug);
          if (!catalogHero) return;
          await heroPoolRepository.add(exec, {
            slug: catalogHero.slug,
            name: catalogHero.name,
            position: position ?? catalogHero.positions[0] ?? null,
            accentColor: catalogHero.color,
          });
        });
      },

      async updateHero(id, patch) {
        await withExec(async (exec) => {
          await heroPoolRepository.update(exec, id, patch);
        });
      },

      async removeHero(id) {
        await withExec(async (exec) => {
          await heroPoolRepository.remove(exec, id);
        });
      },

      async setSessionStatus(sessionId, completed) {
        await withExec(async (exec) => {
          if (completed) {
            await sessionsRepository.complete(exec, sessionId);
          } else {
            await sessionsRepository.reopen(exec, sessionId);
          }
          const profile = dataRef.current.profile;
          await progressRepository.syncDay(exec, todayISO(), profile?.currentMmr ?? 0);
        });
      },

      async logMatch(input) {
        await withExec(async (exec) => {
          const profile = await profileRepository.get(exec);
          if (!profile) return;
          const delta = Math.abs(input.deltaMmr);
          const mmrAfter = Math.max(0, profile.currentMmr + (input.result === 'win' ? delta : -delta));
          const heroName = input.heroId
            ? dataRef.current.heroes.find((hero) => hero.id === input.heroId)?.name ?? ''
            : '';

          await exec.withTransactionAsync(async () => {
            await matchesRepository.add(exec, {
              heroId: input.heroId,
              heroName,
              position: input.position,
              result: input.result,
              mmrBefore: profile.currentMmr,
              mmrAfter,
              durationMinutes: input.durationMinutes,
              notes: input.notes,
            });
            await profileRepository.update(exec, { currentMmr: mmrAfter });
            await progressRepository.syncDay(exec, todayISO(), mmrAfter);
          });
        });
      },

      async addBlock(input) {
        await withExec(async (exec) => {
          const blocks = await scheduleRepository.list(exec);
          await scheduleRepository.add(exec, {
            ...input,
            sortOrder: blocks.length,
          });
          await resyncToday(exec);
        });
      },

      async updateBlock(id, patch) {
        await withExec(async (exec) => {
          await scheduleRepository.update(exec, id, patch);
          await resyncToday(exec);
        });
      },

      async removeBlock(id) {
        await withExec(async (exec) => {
          await scheduleRepository.remove(exec, id);
          await resyncToday(exec);
        });
      },

      async toggleRestDay(day) {
        await withExec(async (exec) => {
          const settings = await settingsRepository.get(exec);
          const next = settings.restDays.includes(day)
            ? settings.restDays.filter((item) => item !== day)
            : [...settings.restDays, day];
          await settingsRepository.setRestDays(exec, next);
        });
      },

      async setFocusAreas(areas) {
        await withExec(async (exec) => {
          await progressRepository.setFocusAreas(exec, todayISO(), areas);
        });
      },

      async forceTodayPlan() {
        await withExec(async (exec) => {
          await rebuildTodayPlan(exec, true);
        });
      },
    };
  }, [refresh]);

  const value = useMemo<AppContextValue>(
    () => ({ ready, error, data, actions, refresh }),
    [ready, error, data, actions, refresh],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used inside <AppProvider>');
  return context;
}
