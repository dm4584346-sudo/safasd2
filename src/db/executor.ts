export type SqlValue = string | number | null;

export type RunResult = {
  lastInsertRowId: number;
  changes: number;
};

/**
 * Minimal SQL surface used by every repository.
 * Implemented by expo-sqlite on device (`ExpoSqlExecutor`) and by a plain
 * SQLite driver in tooling/tests, so query logic can be verified off-device.
 */
export interface SqlExecutor {
  execAsync(sql: string): Promise<void>;
  runAsync(sql: string, params?: SqlValue[]): Promise<RunResult>;
  getAllAsync<T>(sql: string, params?: SqlValue[]): Promise<T[]>;
  getFirstAsync<T>(sql: string, params?: SqlValue[]): Promise<T | null>;
  withTransactionAsync<T>(task: () => Promise<T>): Promise<T>;
}

export type SqliteRow = Record<string, string | number | null>;
