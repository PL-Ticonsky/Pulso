import type { DateRange } from '@/types/models';
import { endOfLocalDayExclusive, startOfLocalDay } from '@/utils/date';

export type AnalyticsPeriod = 'today' | 'yesterday' | 'week' | 'month' | 'last7' | 'last30';

export function getPeriodRange(
  period: AnalyticsPeriod,
  now = new Date(),
  weekStartsMonday = true,
): DateRange {
  let start = startOfLocalDay(now);
  let end = endOfLocalDayExclusive(now);
  if (period === 'yesterday') {
    end = start;
    start = new Date(start);
    start.setDate(start.getDate() - 1);
  } else if (period === 'week') {
    const weekday = start.getDay();
    const offset = weekStartsMonday ? (weekday + 6) % 7 : weekday;
    start.setDate(start.getDate() - offset);
  } else if (period === 'month') {
    start.setDate(1);
  } else if (period === 'last7' || period === 'last30') {
    start.setDate(start.getDate() - (period === 'last7' ? 6 : 29));
  }
  return { startUtc: start.toISOString(), endUtc: end.toISOString() };
}

export function previousEquivalentRange(range: DateRange): DateRange {
  const start = new Date(range.startUtc).getTime();
  const end = new Date(range.endUtc).getTime();
  const duration = end - start;
  return {
    startUtc: new Date(start - duration).toISOString(),
    endUtc: new Date(start).toISOString(),
  };
}
