import { asExecutor, openDatabase, type SQLiteDatabase } from './database';
import type { SqlExecutor } from './executor';
import { settingsRepository } from './repositories/settingsRepository';
import { applyMigrations } from './schema';

export type DatabaseBundle = {
  db: SQLiteDatabase;
  exec: SqlExecutor;
};

let bundle: Promise<DatabaseBundle> | null = null;

async function init(): Promise<DatabaseBundle> {
  const db = await openDatabase('dotaprolab.db');
  const exec = asExecutor(db);
  await applyMigrations(exec);
  await settingsRepository.ensureDefaults(exec);
  return { db, exec };
}

/** Single SQLite connection shared by the whole app; migrations run once. */
export function getDatabase(): Promise<DatabaseBundle> {
  if (!bundle) {
    bundle = init().catch((error: unknown) => {
      bundle = null;
      throw error;
    });
  }
  return bundle;
}
