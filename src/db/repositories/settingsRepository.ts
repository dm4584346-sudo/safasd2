import { nowTimestamp } from '../mappers';
import type { SqlExecutor } from '../executor';
import { DEFAULT_SETTINGS, type AppSettings } from '@/domain/types';

export const SETTINGS_KEYS = {
  restDays: 'rest_days',
  notifications: 'notifications_enabled',
  targetMmr: 'target_mmr',
  mmrSnapshots: 'mmr_snapshots_enabled',
} as const;

export const settingsRepository = {
  async get(exec: SqlExecutor): Promise<AppSettings> {
    const rows = await exec.getAllAsync<{ key: string; value: string }>('SELECT key, value FROM Settings');
    const map = new Map(rows.map((row) => [row.key, row.value]));

    let restDays = DEFAULT_SETTINGS.restDays;
    const restRaw = map.get(SETTINGS_KEYS.restDays);
    if (restRaw) {
      try {
        const parsed: unknown = JSON.parse(restRaw);
        if (Array.isArray(parsed)) {
          restDays = parsed.filter((day): day is number => typeof day === 'number' && day >= 0 && day <= 6);
        }
      } catch {
        restDays = DEFAULT_SETTINGS.restDays;
      }
    }

    const targetMmrRaw = map.get(SETTINGS_KEYS.targetMmr);
    const targetMmr = targetMmrRaw ? Number(targetMmrRaw) : DEFAULT_SETTINGS.targetMmr;

    return {
      restDays,
      notificationsEnabled:
        (map.get(SETTINGS_KEYS.notifications) ?? String(DEFAULT_SETTINGS.notificationsEnabled)) === 'true',
      targetMmr: Number.isFinite(targetMmr) ? targetMmr : DEFAULT_SETTINGS.targetMmr,
      mmrSnapshotsEnabled:
        (map.get(SETTINGS_KEYS.mmrSnapshots) ?? String(DEFAULT_SETTINGS.mmrSnapshotsEnabled)) === 'true',
    };
  },

  async set(exec: SqlExecutor, key: string, value: string): Promise<void> {
    await exec.runAsync(
      `INSERT INTO Settings (key, value, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
      [key, value, nowTimestamp()],
    );
  },

  async setRestDays(exec: SqlExecutor, days: number[]): Promise<void> {
    const normalized = Array.from(new Set(days.filter((day) => day >= 0 && day <= 6))).sort();
    await settingsRepository.set(exec, SETTINGS_KEYS.restDays, JSON.stringify(normalized));
  },

  async ensureDefaults(exec: SqlExecutor): Promise<void> {
    const existing = await exec.getFirstAsync<{ count: number }>('SELECT COUNT(*) AS count FROM Settings');
    if ((existing?.count ?? 0) > 0) return;
    await settingsRepository.set(exec, SETTINGS_KEYS.restDays, JSON.stringify(DEFAULT_SETTINGS.restDays));
    await settingsRepository.set(exec, SETTINGS_KEYS.notifications, String(DEFAULT_SETTINGS.notificationsEnabled));
    await settingsRepository.set(exec, SETTINGS_KEYS.targetMmr, String(DEFAULT_SETTINGS.targetMmr));
    await settingsRepository.set(exec, SETTINGS_KEYS.mmrSnapshots, String(DEFAULT_SETTINGS.mmrSnapshotsEnabled));
  },
};
