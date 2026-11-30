import { nowTimestamp, type ProfileRow, toProfile } from '../mappers';
import type { SqlExecutor } from '../executor';
import type { UserProfile } from '@/domain/types';
import { DEFAULT_TARGET_MMR } from '@/domain/scheduleTemplate';

export type ProfileInput = {
  nickname: string;
  currentMmr: number;
  targetMmr: number;
  primaryPosition: UserProfile['primaryPosition'];
  secondaryPosition: UserProfile['secondaryPosition'];
  tertiaryPosition: UserProfile['tertiaryPosition'];
  weeklyHours: number;
};

export const profileRepository = {
  async get(exec: SqlExecutor): Promise<UserProfile | null> {
    const row = await exec.getFirstAsync<ProfileRow>('SELECT * FROM UserProfile WHERE id = 1');
    return row ? toProfile(row) : null;
  },

  async create(exec: SqlExecutor, input: ProfileInput): Promise<UserProfile> {
    const now = nowTimestamp();
    await exec.runAsync(
      `INSERT INTO UserProfile
        (id, nickname, current_mmr, target_mmr, primary_position, secondary_position, tertiary_position,
         weekly_hours, onboarding_completed, created_at, updated_at)
       VALUES (1, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)
       ON CONFLICT(id) DO NOTHING`,
      [
        input.nickname,
        input.currentMmr,
        input.targetMmr,
        input.primaryPosition,
        input.secondaryPosition,
        input.tertiaryPosition,
        input.weeklyHours,
        now,
        now,
      ],
    );
    const profile = await profileRepository.get(exec);
    if (!profile) throw new Error('Failed to create profile');
    return profile;
  },

  async update(exec: SqlExecutor, input: Partial<ProfileInput> & { onboardingCompleted?: boolean }): Promise<UserProfile> {
    const existing = await profileRepository.get(exec);
    if (!existing) throw new Error('Profile does not exist');

    const next = {
      nickname: input.nickname ?? existing.nickname,
      currentMmr: input.currentMmr ?? existing.currentMmr,
      targetMmr: input.targetMmr ?? existing.targetMmr,
      primaryPosition: input.primaryPosition ?? existing.primaryPosition,
      secondaryPosition: input.secondaryPosition ?? existing.secondaryPosition,
      tertiaryPosition: input.tertiaryPosition ?? existing.tertiaryPosition,
      weeklyHours: input.weeklyHours ?? existing.weeklyHours,
      onboardingCompleted: input.onboardingCompleted ?? existing.onboardingCompleted,
    };

    await exec.runAsync(
      `UPDATE UserProfile SET
        nickname = ?, current_mmr = ?, target_mmr = ?,
        primary_position = ?, secondary_position = ?, tertiary_position = ?,
        weekly_hours = ?, onboarding_completed = ?, updated_at = ?
       WHERE id = 1`,
      [
        next.nickname,
        next.currentMmr,
        next.targetMmr,
        next.primaryPosition,
        next.secondaryPosition,
        next.tertiaryPosition,
        next.weeklyHours,
        next.onboardingCompleted ? 1 : 0,
        nowTimestamp(),
      ],
    );
    const updated = await profileRepository.get(exec);
    if (!updated) throw new Error('Failed to update profile');
    return updated;
  },
};

export { DEFAULT_TARGET_MMR };
