/**
 * SQLite schema for DOTA PRO LAB.
 *
 * Migrations are append-only: never edit a shipped migration, add a new one.
 * Phase 2/3 features (AI coach, draft trainer, replay analyzer, OpenDota import)
 * plug into dedicated repositories and can add tables through new migrations
 * without touching the tables below.
 */
export const SCHEMA_VERSION = 2;

export const MIGRATION_1: string[] = [
  `CREATE TABLE IF NOT EXISTS UserProfile (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    nickname TEXT NOT NULL,
    current_mmr INTEGER NOT NULL DEFAULT 0,
    target_mmr INTEGER NOT NULL DEFAULT 4000,
    primary_position TEXT NOT NULL DEFAULT 'offlane',
    secondary_position TEXT NOT NULL DEFAULT 'soft_support',
    tertiary_position TEXT NOT NULL DEFAULT 'hard_support',
    weekly_hours INTEGER NOT NULL DEFAULT 20,
    onboarding_completed INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS HeroPool (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    position TEXT,
    matches INTEGER NOT NULL DEFAULT 0,
    wins INTEGER NOT NULL DEFAULT 0,
    mastery_level INTEGER NOT NULL DEFAULT 1,
    strengths TEXT NOT NULL DEFAULT '[]',
    weaknesses TEXT NOT NULL DEFAULT '[]',
    accent_color TEXT NOT NULL DEFAULT '#8B5CF6',
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS TrainingSchedule (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    type TEXT NOT NULL,
    start_time TEXT NOT NULL,
    duration_minutes INTEGER NOT NULL,
    day_of_week INTEGER,
    is_break INTEGER NOT NULL DEFAULT 0,
    sort_order INTEGER NOT NULL DEFAULT 0,
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS TrainingSessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    block_id INTEGER REFERENCES TrainingSchedule(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    type TEXT NOT NULL,
    date TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'planned',
    planned_minutes INTEGER NOT NULL DEFAULT 0,
    actual_minutes INTEGER NOT NULL DEFAULT 0,
    notes TEXT NOT NULL DEFAULT '',
    completed_at TEXT,
    created_at TEXT NOT NULL,
    UNIQUE (date, block_id)
  )`,
  `CREATE TABLE IF NOT EXISTS MatchHistory (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    hero_id INTEGER REFERENCES HeroPool(id) ON DELETE SET NULL,
    hero_name TEXT NOT NULL DEFAULT '',
    position TEXT,
    result TEXT NOT NULL CHECK (result IN ('win', 'loss')),
    mmr_before INTEGER NOT NULL DEFAULT 0,
    mmr_after INTEGER NOT NULL DEFAULT 0,
    duration_minutes INTEGER,
    notes TEXT NOT NULL DEFAULT '',
    played_at TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS UserProgress (
    date TEXT PRIMARY KEY,
    mmr INTEGER NOT NULL DEFAULT 0,
    matches INTEGER NOT NULL DEFAULT 0,
    wins INTEGER NOT NULL DEFAULT 0,
    training_minutes INTEGER NOT NULL DEFAULT 0,
    sessions_completed INTEGER NOT NULL DEFAULT 0,
    tasks_completed INTEGER NOT NULL DEFAULT 0,
    exercises_completed INTEGER NOT NULL DEFAULT 0,
    streak INTEGER NOT NULL DEFAULT 0,
    strengths TEXT NOT NULL DEFAULT '[]',
    weaknesses TEXT NOT NULL DEFAULT '[]',
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS TrainingStatistics (
    date TEXT PRIMARY KEY,
    sessions_planned INTEGER NOT NULL DEFAULT 0,
    sessions_completed INTEGER NOT NULL DEFAULT 0,
    minutes_trained INTEGER NOT NULL DEFAULT 0,
    tasks_completed INTEGER NOT NULL DEFAULT 0,
    exercises_completed INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS Settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_sessions_date ON TrainingSessions (date)`,
  `CREATE INDEX IF NOT EXISTS idx_sessions_status ON TrainingSessions (status)`,
  `CREATE INDEX IF NOT EXISTS idx_schedule_day ON TrainingSchedule (day_of_week, sort_order)`,
  `CREATE INDEX IF NOT EXISTS idx_matches_played ON MatchHistory (played_at)`,
  `CREATE INDEX IF NOT EXISTS idx_progress_date ON UserProgress (date)`,
];

/**
 * Phase 2 training system. Content (scenarios, item and draft data) lives in
 * the app bundle; these tables only persist the learner's answers, the error
 * repetition queue and the coach's conversation memory.
 */
export const MIGRATION_2: string[] = [
  `CREATE TABLE IF NOT EXISTS TrainingAttempts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    module TEXT NOT NULL,
    drill_id TEXT NOT NULL,
    family_id TEXT NOT NULL,
    category TEXT NOT NULL,
    difficulty TEXT NOT NULL,
    position TEXT,
    hero_name TEXT NOT NULL DEFAULT '',
    option_id TEXT NOT NULL,
    option_label TEXT NOT NULL DEFAULT '',
    argument TEXT NOT NULL DEFAULT '',
    context TEXT NOT NULL DEFAULT '',
    score INTEGER NOT NULL,
    verdict TEXT NOT NULL,
    duration_seconds INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_attempts_created ON TrainingAttempts (created_at)`,
  `CREATE INDEX IF NOT EXISTS idx_attempts_family ON TrainingAttempts (family_id, created_at)`,
  `CREATE INDEX IF NOT EXISTS idx_attempts_category ON TrainingAttempts (category)`,
  `CREATE INDEX IF NOT EXISTS idx_attempts_module ON TrainingAttempts (module)`,
  `CREATE TABLE IF NOT EXISTS MistakeQueue (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    category TEXT NOT NULL,
    family_id TEXT NOT NULL,
    source_attempt_id INTEGER REFERENCES TrainingAttempts(id) ON DELETE SET NULL,
    module TEXT NOT NULL DEFAULT 'situation',
    context TEXT NOT NULL DEFAULT '{}',
    ease REAL NOT NULL DEFAULT 2.5,
    interval_days REAL NOT NULL DEFAULT 0,
    repetitions INTEGER NOT NULL DEFAULT 0,
    lapses INTEGER NOT NULL DEFAULT 1,
    due_at TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'learning',
    last_score INTEGER NOT NULL DEFAULT 0,
    best_score INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS idx_mistakes_family ON MistakeQueue (family_id)`,
  `CREATE INDEX IF NOT EXISTS idx_mistakes_due ON MistakeQueue (status, due_at)`,
  `CREATE TABLE IF NOT EXISTS CoachMessages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    role TEXT NOT NULL CHECK (role IN ('coach', 'player')),
    text TEXT NOT NULL,
    context TEXT NOT NULL DEFAULT '{}',
    created_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_coach_messages_created ON CoachMessages (created_at)`,
];

export type Migration = {
  version: number;
  statements: string[];
};

export const MIGRATIONS: Migration[] = [
  { version: 1, statements: MIGRATION_1 },
  { version: 2, statements: MIGRATION_2 },
];

export async function applyMigrations(exec: {
  execAsync: (sql: string) => Promise<void>;
  getFirstAsync: <T>(sql: string) => Promise<T | null>;
}): Promise<number> {
  const current = await exec.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let version = current?.user_version ?? 0;

  for (const migration of MIGRATIONS) {
    if (migration.version <= version) continue;
    for (const statement of migration.statements) {
      await exec.execAsync(statement);
    }
    await exec.execAsync(`PRAGMA user_version = ${migration.version}`);
    version = migration.version;
  }

  return version;
}
