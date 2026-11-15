import type { SQLiteDatabase } from 'expo-sqlite';

import { getDatabase } from '@/database/database';
import { type GoalRow, mapGoal } from '@/database/mappers';
import {
  calculateGoalProgress,
  goalProgressStatus,
  goalPeriodRange,
  goalSubperiods,
  localDateKey,
  type GoalProgress,
  type GoalProgressStatus,
} from '@/features/goals/goalEngine';
import { intersectionMs } from '@/features/timer/engine';
import type {
  ActivityGoal,
  ActivityGoalDetails,
  DateRange,
  GoalPeriod,
  WeekStart,
} from '@/types/models';
import { AppError } from '@/utils/errors';
import { createId } from '@/utils/uuid';

interface GoalDetailsRow extends GoalRow {
  activity_name: string;
  category_name: string;
  category_color: string;
}

const goalDetailsSql = `
  SELECT g.*, a.name AS activity_name, c.name AS category_name, c.color AS category_color
  FROM activity_goals g
  JOIN activities a ON a.id = g.activity_id
  JOIN categories c ON c.id = a.category_id`;

function mapDetails(row: GoalDetailsRow): ActivityGoalDetails {
  return {
    ...mapGoal(row),
    activityName: row.activity_name,
    categoryName: row.category_name,
    categoryColor: row.category_color,
  };
}

export async function listGoals(options?: {
  activityId?: string;
  includeHistory?: boolean;
}): Promise<ActivityGoalDetails[]> {
  const db = await getDatabase();
  const where: string[] = [];
  const params: string[] = [];
  if (options?.activityId) {
    where.push('g.activity_id = ?');
    params.push(options.activityId);
  }
  if (!options?.includeHistory) where.push('g.is_active = 1');
  const rows = await db.getAllAsync<GoalDetailsRow>(
    `${goalDetailsSql}${where.length ? ` WHERE ${where.join(' AND ')}` : ''}
     ORDER BY g.is_active DESC, a.name COLLATE NOCASE,
       CASE g.period_type WHEN 'daily' THEN 1 WHEN 'weekly' THEN 2 ELSE 3 END,
       g.starts_on DESC, g.created_at DESC`,
    params,
  );
  return rows.map(mapDetails);
}

export async function getActiveGoalsForActivity(activityId: string): Promise<ActivityGoal[]> {
  return (await listGoals({ activityId })).map(
    ({ activityName: _a, categoryName: _c, categoryColor: _k, ...goal }) => goal,
  );
}

async function assertActivityExists(db: SQLiteDatabase, activityId: string): Promise<void> {
  const activity = await db.getFirstAsync<{ id: string }>(
    'SELECT id FROM activities WHERE id = ?',
    [activityId],
  );
  if (!activity) throw new AppError('No se encontró la actividad.', 'ACTIVITY_NOT_FOUND');
}

export async function replaceActivityGoal(input: {
  activityId: string;
  periodType: GoalPeriod;
  targetSeconds: number;
  effectiveDate?: Date;
}): Promise<string> {
  if (!Number.isFinite(input.targetSeconds) || input.targetSeconds <= 0)
    throw new AppError('La meta debe ser mayor que cero.', 'INVALID_GOAL_TARGET');
  const db = await getDatabase();
  const id = createId();
  const now = new Date().toISOString();
  const startsOn = localDateKey(input.effectiveDate);
  await db.withExclusiveTransactionAsync(async (transaction) => {
    await assertActivityExists(transaction, input.activityId);
    const current = await transaction.getFirstAsync<GoalRow>(
      `SELECT * FROM activity_goals
       WHERE activity_id = ? AND period_type = ? AND is_active = 1 LIMIT 1`,
      [input.activityId, input.periodType],
    );
    if (current) {
      await transaction.runAsync(
        `UPDATE activity_goals
         SET is_active = 0, ends_on = ?, updated_at = ? WHERE id = ?`,
        [startsOn, now, current.id],
      );
    }
    await transaction.runAsync(
      `INSERT INTO activity_goals
       (id, activity_id, period_type, target_seconds, starts_on, is_active, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 1, ?, ?)`,
      [id, input.activityId, input.periodType, Math.round(input.targetSeconds), startsOn, now, now],
    );
  });
  return id;
}

export async function archiveActivityGoal(id: string, effectiveDate = new Date()): Promise<void> {
  const db = await getDatabase();
  const now = new Date().toISOString();
  const result = await db.runAsync(
    `UPDATE activity_goals SET is_active = 0, ends_on = ?, updated_at = ?
     WHERE id = ? AND is_active = 1`,
    [localDateKey(effectiveDate), now, id],
  );
  if (result.changes !== 1) throw new AppError('La meta ya no está activa.', 'GOAL_NOT_ACTIVE');
}

export async function restoreActivityGoal(id: string): Promise<string> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<GoalRow>('SELECT * FROM activity_goals WHERE id = ?', [id]);
  if (!row) throw new AppError('No se encontró la meta.', 'GOAL_NOT_FOUND');
  return replaceActivityGoal({
    activityId: row.activity_id,
    periodType: row.period_type,
    targetSeconds: row.target_seconds,
  });
}

interface SegmentRangeRow {
  started_at_utc: string;
  ended_at_utc: string | null;
}

export async function getActivityTrackedSeconds(
  activityId: string,
  range: DateRange,
  now = new Date(),
): Promise<number> {
  const db = await getDatabase();
  const nowIso = now.toISOString();
  const rows = await db.getAllAsync<SegmentRangeRow>(
    `SELECT seg.started_at_utc, seg.ended_at_utc
     FROM session_segments seg
     JOIN sessions s ON s.id = seg.session_id
     WHERE s.activity_id = ? AND seg.started_at_utc < ?
       AND COALESCE(seg.ended_at_utc, ?) > ?`,
    [activityId, range.endUtc, nowIso, range.startUtc],
  );
  const milliseconds = rows.reduce(
    (sum, row) =>
      sum +
      intersectionMs(row.started_at_utc, row.ended_at_utc ?? nowIso, range.startUtc, range.endUtc),
    0,
  );
  return Math.round(milliseconds / 1000);
}

export async function getGoalProgress(
  goal: Pick<ActivityGoal, 'activityId' | 'periodType' | 'targetSeconds'>,
  weekStart: WeekStart,
  now = new Date(),
): Promise<GoalProgress> {
  const range = goalPeriodRange(goal.periodType, now, weekStart);
  return calculateGoalProgress(
    await getActivityTrackedSeconds(goal.activityId, range, now),
    goal.targetSeconds,
  );
}

export interface AnalyticsGoalProgress extends ActivityGoalDetails {
  periodLabel: string;
  range: DateRange;
  progress: GoalProgress;
  progressStatus: GoalProgressStatus;
}

function localDateBoundary(value: string): Date {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year!, month! - 1, day!);
}

export async function listGoalProgressForRange(input: {
  range: DateRange;
  periods: GoalPeriod[];
  weekStart: WeekStart;
  now?: Date;
}): Promise<AnalyticsGoalProgress[]> {
  const now = input.now ?? new Date();
  const goals = (await listGoals({ includeHistory: true })).filter((goal) =>
    input.periods.includes(goal.periodType),
  );
  const output: AnalyticsGoalProgress[] = [];
  for (const periodType of input.periods) {
    const subperiods = goalSubperiods(periodType, input.range, input.weekStart);
    for (const goal of goals.filter((item) => item.periodType === periodType)) {
      const validityStart = localDateBoundary(goal.startsOn).getTime();
      const validityEnd = goal.endsOn
        ? localDateBoundary(goal.endsOn).getTime()
        : Number.POSITIVE_INFINITY;
      for (const period of subperiods) {
        const start = Math.max(new Date(period.startUtc).getTime(), validityStart);
        const end = Math.min(new Date(period.endUtc).getTime(), validityEnd, now.getTime());
        if (end <= start) continue;
        const range = {
          startUtc: new Date(start).toISOString(),
          endUtc: new Date(end).toISOString(),
        };
        const progress = calculateGoalProgress(
          await getActivityTrackedSeconds(goal.activityId, range, now),
          goal.targetSeconds,
        );
        output.push({
          ...goal,
          periodLabel: period.label,
          range,
          progress,
          progressStatus: goalProgressStatus(progress),
        });
      }
    }
  }
  return output.sort((left, right) =>
    left.range.startUtc === right.range.startUtc
      ? left.activityName.localeCompare(right.activityName)
      : right.range.startUtc.localeCompare(left.range.startUtc),
  );
}
