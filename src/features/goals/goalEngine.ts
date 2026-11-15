import type { DateRange, GoalPeriod, WeekStart } from '@/types/models';

export interface GoalProgress {
  elapsedSeconds: number;
  targetSeconds: number;
  remainingSeconds: number;
  percentage: number;
  completed: boolean;
}

export type GoalProgressStatus = 'not-started' | 'in-progress' | 'reached' | 'exceeded';

export function goalProgressStatus(progress: GoalProgress): GoalProgressStatus {
  if (progress.elapsedSeconds <= 0) return 'not-started';
  if (progress.elapsedSeconds < progress.targetSeconds) return 'in-progress';
  if (progress.elapsedSeconds === progress.targetSeconds) return 'reached';
  return 'exceeded';
}

export interface GoalSubperiod {
  startUtc: string;
  endUtc: string;
  label: string;
}

export function goalSubperiods(
  period: GoalPeriod,
  range: DateRange,
  weekStart: WeekStart,
): GoalSubperiod[] {
  const rangeStart = new Date(range.startUtc);
  const rangeEnd = new Date(range.endUtc);
  const first = new Date(goalPeriodRange(period, rangeStart, weekStart).startUtc);
  const periods: GoalSubperiod[] = [];
  let cursor = first;
  while (cursor < rangeEnd && periods.length < 400) {
    const natural = goalPeriodRange(period, new Date(cursor.getTime() + 60_000), weekStart);
    const naturalEnd = new Date(natural.endUtc);
    const clippedStart = new Date(Math.max(cursor.getTime(), rangeStart.getTime()));
    const clippedEnd = new Date(Math.min(naturalEnd.getTime(), rangeEnd.getTime()));
    if (clippedEnd > clippedStart) {
      const formatter = new Intl.DateTimeFormat(
        'es',
        period === 'daily'
          ? { day: 'numeric', month: 'short', year: 'numeric' }
          : { day: 'numeric', month: 'short' },
      );
      periods.push({
        startUtc: clippedStart.toISOString(),
        endUtc: clippedEnd.toISOString(),
        label:
          period === 'daily'
            ? formatter.format(clippedStart)
            : `${formatter.format(clippedStart)} – ${formatter.format(new Date(clippedEnd.getTime() - 1))}`,
      });
    }
    cursor = naturalEnd;
  }
  return periods;
}

export function localDateKey(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function goalPeriodRange(
  period: GoalPeriod,
  now = new Date(),
  weekStart: WeekStart = 'monday',
): DateRange {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  if (period === 'weekly') {
    const offset = weekStart === 'monday' ? (start.getDay() + 6) % 7 : start.getDay();
    start.setDate(start.getDate() - offset);
  } else if (period === 'monthly') {
    start.setDate(1);
  }
  const end = new Date(start);
  if (period === 'daily') end.setDate(end.getDate() + 1);
  if (period === 'weekly') end.setDate(end.getDate() + 7);
  if (period === 'monthly') end.setMonth(end.getMonth() + 1);
  return { startUtc: start.toISOString(), endUtc: end.toISOString() };
}

export function calculateGoalProgress(elapsedSeconds: number, targetSeconds: number): GoalProgress {
  const safeElapsed = Math.max(0, Math.round(elapsedSeconds));
  const safeTarget = Math.max(1, Math.round(targetSeconds));
  return {
    elapsedSeconds: safeElapsed,
    targetSeconds: safeTarget,
    remainingSeconds: Math.max(0, safeTarget - safeElapsed),
    percentage: (safeElapsed / safeTarget) * 100,
    completed: safeElapsed >= safeTarget,
  };
}

export const goalPeriodLabel: Record<GoalPeriod, string> = {
  daily: 'Diaria',
  weekly: 'Semanal',
  monthly: 'Mensual',
};
