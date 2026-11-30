export const DAY_MS = 24 * 60 * 60 * 1000;

export function toISODate(date: Date): string {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function todayISO(): string {
  return toISODate(new Date());
}

export function parseISODate(value: string): Date {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, (month ?? 1) - 1, day ?? 1);
}

/** Monday-first weekday index: 0 = Monday ... 6 = Sunday. */
export function weekdayIndex(date: Date = new Date()): number {
  return (date.getDay() + 6) % 7;
}

export function addDays(date: Date, amount: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + amount);
  return next;
}

export function dateRange(endISO: string, days: number): string[] {
  const end = parseISODate(endISO);
  const result: string[] = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    result.push(toISODate(addDays(end, -i)));
  }
  return result;
}

export function shortDate(iso: string): string {
  const date = parseISODate(iso);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function longDate(date: Date = new Date()): string {
  return date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
}

export function minutesToClock(startTime: string, offsetMinutes: number): string {
  const [hours, minutes] = startTime.split(':').map(Number);
  const total = (hours * 60 + minutes + offsetMinutes) % (24 * 60);
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${`${h}`.padStart(2, '0')}:${`${m}`.padStart(2, '0')}`;
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${hours}h` : `${hours}h ${rest}m`;
}

export function greeting(date: Date = new Date()): string {
  const hour = date.getHours();
  if (hour < 5) return 'Late night grind';
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}
