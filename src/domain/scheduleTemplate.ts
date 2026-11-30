import type { TrainingBlockType } from './types';

export type TemplateBlock = {
  title: string;
  type: TrainingBlockType;
  startTime: string;
  durationMinutes: number;
  isBreak: boolean;
};

export const DEFAULT_TARGET_MMR = 4000;
export const DEFAULT_WEEKLY_HOURS = 20;
export const MAX_WEEKLY_HOURS = 60;

export const WEEKDAYS = [
  { index: 0, label: 'Mon', full: 'Monday' },
  { index: 1, label: 'Tue', full: 'Tuesday' },
  { index: 2, label: 'Wed', full: 'Wednesday' },
  { index: 3, label: 'Thu', full: 'Thursday' },
  { index: 4, label: 'Fri', full: 'Friday' },
  { index: 5, label: 'Sat', full: 'Saturday' },
  { index: 6, label: 'Sun', full: 'Sunday' },
];

/**
 * Phase 1 starter plan: exactly 6 hours of wall-clock training time,
 * 5h 15m of focused work plus 1h of structured breaks.
 */
export const DEFAULT_SCHEDULE_TEMPLATE: TemplateBlock[] = [
  { title: 'Meta & patch theory', type: 'theory', startTime: '18:00', durationMinutes: 45, isBreak: false },
  { title: 'Last-hit & mechanics drill', type: 'mechanics', startTime: '18:45', durationMinutes: 45, isBreak: false },
  { title: 'Break', type: 'break', startTime: '19:30', durationMinutes: 15, isBreak: true },
  { title: 'Ranked block', type: 'ranked', startTime: '19:45', durationMinutes: 90, isBreak: false },
  { title: 'Dinner break', type: 'break', startTime: '21:15', durationMinutes: 30, isBreak: true },
  { title: 'Replay review', type: 'analysis', startTime: '21:45', durationMinutes: 45, isBreak: false },
  { title: 'Situational drills', type: 'situational', startTime: '22:30', durationMinutes: 45, isBreak: false },
  { title: 'Break', type: 'break', startTime: '23:15', durationMinutes: 15, isBreak: true },
  { title: 'Closing ranked game', type: 'ranked', startTime: '23:30', durationMinutes: 30, isBreak: false },
];

export const DEFAULT_DAY_START = '18:00';

export function totalTemplateMinutes(blocks: { durationMinutes: number }[]) {
  return blocks.reduce((sum, block) => sum + block.durationMinutes, 0);
}
