import * as SQLite from 'expo-sqlite';

import type { SqlExecutor, SqlValue } from './executor';

/**
 * expo-sqlite adapter implementing the repository-layer SqlExecutor contract.
 * Keeps all SQL code decoupled from the driver so it can be reused in tooling.
 */
export function asExecutor(db: SQLite.SQLiteDatabase): SqlExecutor {
  return {
    async execAsync(sql: string) {
      await db.execAsync(sql);
    },
    async runAsync(sql: string, params: SqlValue[] = []) {
      const result = await db.runAsync(sql, params);
      return { lastInsertRowId: Number(result.lastInsertRowId), changes: result.changes };
    },
    async getAllAsync<T>(sql: string, params: SqlValue[] = []) {
      return db.getAllAsync<T>(sql, params);
    },
    async getFirstAsync<T>(sql: string, params: SqlValue[] = []) {
      return db.getFirstAsync<T>(sql, params);
    },
    async withTransactionAsync<T>(task: () => Promise<T>) {
      let result: T;
      await db.withTransactionAsync(async () => {
        result = await task();
      });
      return result!;
    },
  };
}

export { openDatabaseSync } from 'expo-sqlite';
export type { SQLiteDatabase } from 'expo-sqlite';

export async function openDatabase(name = 'dotaprolab.db'): Promise<SQLite.SQLiteDatabase> {
  const db = SQLite.openDatabaseSync(name);
  await db.execAsync('PRAGMA journal_mode = WAL');
  await db.execAsync('PRAGMA foreign_keys = ON');
  return db;
}
