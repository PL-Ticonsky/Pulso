import { getDatabase } from '@/database/database';
import {
  buildAnalytics,
  type AnalyticsResult,
  type AnalyticsSegment,
} from '@/features/analytics/analyticsEngine';
import { previousEquivalentRange } from '@/features/analytics/periods';
import type { DateRange } from '@/types/models';

interface AnalyticsRow {
  session_id: string;
  activity_id: string;
  activity_name: string;
  category_id: string;
  category_name: string;
  category_color: string;
  started_at_utc: string;
  ended_at_utc: string;
}

async function getSegments(range: DateRange, nowIso: string): Promise<AnalyticsSegment[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<AnalyticsRow>(
    `SELECT s.id AS session_id, a.id AS activity_id, a.name AS activity_name,
            c.id AS category_id, c.name AS category_name, c.color AS category_color,
            seg.started_at_utc, seg.ended_at_utc
     FROM session_segments seg
     JOIN sessions s ON s.id = seg.session_id
     JOIN activities a ON a.id = s.activity_id
     JOIN categories c ON c.id = a.category_id
     WHERE seg.started_at_utc < ? AND COALESCE(seg.ended_at_utc, ?) > ?`,
    [range.endUtc, nowIso, range.startUtc],
  );
  return rows.map((row) => ({
    sessionId: row.session_id,
    activityId: row.activity_id,
    activityName: row.activity_name,
    categoryId: row.category_id,
    categoryName: row.category_name,
    categoryColor: row.category_color,
    startedAtUtc: row.started_at_utc,
    endedAtUtc: row.ended_at_utc ?? nowIso,
  }));
}

export async function getAnalytics(range: DateRange): Promise<AnalyticsResult> {
  const previous = previousEquivalentRange(range);
  const nowIso = new Date().toISOString();
  const [currentSegments, previousSegments] = await Promise.all([
    getSegments(range, nowIso),
    getSegments(previous, nowIso),
  ]);
  return buildAnalytics(currentSegments, range, previousSegments);
}
