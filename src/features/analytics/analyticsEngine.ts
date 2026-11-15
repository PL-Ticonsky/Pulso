import { intersectionMs, splitIntervalByLocalDay } from '@/features/timer/engine';

export interface AnalyticsSegment {
  sessionId: string;
  activityId: string;
  activityName: string;
  categoryId: string;
  categoryName: string;
  categoryColor: string;
  startedAtUtc: string;
  endedAtUtc: string;
}

export interface DistributionItem {
  id: string;
  name: string;
  color?: string;
  durationSeconds: number;
  percentage: number;
}

export interface AnalyticsResult {
  totalSeconds: number;
  averageDailySeconds: number;
  sessionCount: number;
  busiestDay: string | null;
  topActivity: string | null;
  topCategory: string | null;
  longestSessionSeconds: number;
  comparisonPercentage: number | null;
  daily: DailyAnalyticsItem[];
  categories: DistributionItem[];
  activities: DistributionItem[];
}

export interface DailyAnalyticsItem {
  day: string;
  durationSeconds: number;
  sessionCount: number;
  topCategory: string | null;
}

interface Range {
  startUtc: string;
  endUtc: string;
}

function percentage(value: number, total: number): number {
  return total > 0 ? (value / total) * 100 : 0;
}

function mapDistribution(
  values: Map<string, { name: string; color?: string; ms: number }>,
  totalMs: number,
): DistributionItem[] {
  return [...values.entries()]
    .map(([id, item]) => ({
      id,
      name: item.name,
      ...(item.color ? { color: item.color } : {}),
      durationSeconds: Math.round(item.ms / 1000),
      percentage: percentage(item.ms, totalMs),
    }))
    .sort((a, b) => b.durationSeconds - a.durationSeconds);
}

function calendarDaySpan(startUtc: string, endUtc: string): number {
  const cursor = new Date(startUtc);
  const end = new Date(endUtc);
  if (!Number.isFinite(cursor.getTime()) || !Number.isFinite(end.getTime()) || end <= cursor)
    return 1;
  cursor.setHours(0, 0, 0, 0);
  let days = 0;
  while (cursor < end && days < 10_000) {
    days += 1;
    cursor.setDate(cursor.getDate() + 1);
  }
  return Math.max(1, days);
}

function calendarDayKeys(startUtc: string, endUtc: string): string[] {
  const cursor = new Date(startUtc);
  const end = new Date(endUtc);
  cursor.setHours(0, 0, 0, 0);
  const keys: string[] = [];
  while (cursor < end && keys.length < 10_000) {
    keys.push(
      `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}-${String(cursor.getDate()).padStart(2, '0')}`,
    );
    cursor.setDate(cursor.getDate() + 1);
  }
  return keys;
}

export function totalInRange(segments: AnalyticsSegment[], range: Range): number {
  return segments.reduce(
    (total, segment) =>
      total +
      intersectionMs(segment.startedAtUtc, segment.endedAtUtc, range.startUtc, range.endUtc),
    0,
  );
}

export function buildAnalytics(
  segments: AnalyticsSegment[],
  range: Range,
  previousSegments: AnalyticsSegment[] = [],
): AnalyticsResult {
  const categoryValues = new Map<string, { name: string; color?: string; ms: number }>();
  const activityValues = new Map<string, { name: string; ms: number }>();
  const dailyValues = new Map<
    string,
    { ms: number; sessionIds: Set<string>; categories: Map<string, number> }
  >();
  const sessionValues = new Map<string, number>();
  let totalMs = 0;

  for (const segment of segments) {
    const clippedStart = new Date(
      Math.max(new Date(segment.startedAtUtc).getTime(), new Date(range.startUtc).getTime()),
    );
    const clippedEnd = new Date(
      Math.min(new Date(segment.endedAtUtc).getTime(), new Date(range.endUtc).getTime()),
    );
    if (clippedEnd <= clippedStart) continue;
    const ms = clippedEnd.getTime() - clippedStart.getTime();
    totalMs += ms;
    sessionValues.set(segment.sessionId, (sessionValues.get(segment.sessionId) ?? 0) + ms);
    const category = categoryValues.get(segment.categoryId) ?? {
      name: segment.categoryName,
      color: segment.categoryColor,
      ms: 0,
    };
    category.ms += ms;
    categoryValues.set(segment.categoryId, category);
    const activity = activityValues.get(segment.activityId) ?? {
      name: segment.activityName,
      ms: 0,
    };
    activity.ms += ms;
    activityValues.set(segment.activityId, activity);
    for (const slice of splitIntervalByLocalDay(
      clippedStart.toISOString(),
      clippedEnd.toISOString(),
    )) {
      const daily = dailyValues.get(slice.day) ?? {
        ms: 0,
        sessionIds: new Set<string>(),
        categories: new Map<string, number>(),
      };
      daily.ms += slice.durationMs;
      daily.sessionIds.add(segment.sessionId);
      daily.categories.set(
        segment.categoryName,
        (daily.categories.get(segment.categoryName) ?? 0) + slice.durationMs,
      );
      dailyValues.set(slice.day, daily);
    }
  }

  const categories = mapDistribution(categoryValues, totalMs);
  const activities = mapDistribution(activityValues, totalMs);
  const daily = calendarDayKeys(range.startUtc, range.endUtc).map((day) => {
    const value = dailyValues.get(day);
    const topCategory = value
      ? ([...value.categories.entries()].sort((left, right) => right[1] - left[1])[0]?.[0] ?? null)
      : null;
    return {
      day,
      durationSeconds: Math.round((value?.ms ?? 0) / 1000),
      sessionCount: value?.sessionIds.size ?? 0,
      topCategory,
    };
  });
  const rangeStartMs = new Date(range.startUtc).getTime();
  const rangeEndMs = new Date(range.endUtc).getTime();
  const rangeDurationMs = rangeEndMs - rangeStartMs;
  const previousRange = {
    startUtc: new Date(rangeStartMs - rangeDurationMs).toISOString(),
    endUtc: new Date(rangeStartMs).toISOString(),
  };
  const previousMs = totalInRange(previousSegments, previousRange);
  const daySpan = calendarDaySpan(range.startUtc, range.endUtc);

  return {
    totalSeconds: Math.round(totalMs / 1000),
    averageDailySeconds: Math.round(totalMs / 1000 / daySpan),
    sessionCount: sessionValues.size,
    busiestDay:
      daily.reduce<DailyAnalyticsItem | null>(
        (best, item) => (!best || item.durationSeconds > best.durationSeconds ? item : best),
        null,
      )?.day ?? null,
    topActivity: activities[0]?.name ?? null,
    topCategory: categories[0]?.name ?? null,
    longestSessionSeconds: Math.round(Math.max(0, ...sessionValues.values()) / 1000),
    comparisonPercentage: previousMs > 0 ? ((totalMs - previousMs) / previousMs) * 100 : null,
    daily,
    categories,
    activities,
  };
}
