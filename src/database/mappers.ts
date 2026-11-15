import type { Activity, ActivityGoal, Category, Session, SessionSegment } from '@/types/models';

export interface CategoryRow {
  id: string;
  name: string;
  color: string;
  icon: string;
  sort_order: number;
  is_archived: number;
  created_at: string;
  updated_at: string;
}
export interface ActivityRow {
  id: string;
  category_id: string;
  name: string;
  description: string | null;
  sort_order: number;
  is_archived: number;
  created_at: string;
  updated_at: string;
}
export interface SessionRow {
  id: string;
  activity_id: string;
  started_at_utc: string;
  ended_at_utc: string | null;
  status: Session['status'];
  notes: string | null;
  entry_type: Session['entryType'];
  created_at: string;
  updated_at: string;
}
export interface SegmentRow {
  id: string;
  session_id: string;
  started_at_utc: string;
  ended_at_utc: string | null;
  time_zone: string;
  created_at: string;
  updated_at: string;
}
export interface GoalRow {
  id: string;
  activity_id: string;
  period_type: ActivityGoal['periodType'];
  target_seconds: number;
  starts_on: string;
  ends_on: string | null;
  is_active: number;
  created_at: string;
  updated_at: string;
}

export const mapCategory = (row: CategoryRow): Category => ({
  id: row.id,
  name: row.name,
  color: row.color,
  icon: row.icon,
  sortOrder: row.sort_order,
  isArchived: row.is_archived === 1,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});
export const mapActivity = (row: ActivityRow): Activity => ({
  id: row.id,
  categoryId: row.category_id,
  name: row.name,
  description: row.description,
  sortOrder: row.sort_order,
  isArchived: row.is_archived === 1,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});
export const mapSession = (row: SessionRow): Session => ({
  id: row.id,
  activityId: row.activity_id,
  startedAtUtc: row.started_at_utc,
  endedAtUtc: row.ended_at_utc,
  status: row.status,
  notes: row.notes,
  entryType: row.entry_type,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});
export const mapSegment = (row: SegmentRow): SessionSegment => ({
  id: row.id,
  sessionId: row.session_id,
  startedAtUtc: row.started_at_utc,
  endedAtUtc: row.ended_at_utc,
  timeZone: row.time_zone,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});
export const mapGoal = (row: GoalRow): ActivityGoal => ({
  id: row.id,
  activityId: row.activity_id,
  periodType: row.period_type,
  targetSeconds: row.target_seconds,
  startsOn: row.starts_on,
  endsOn: row.ends_on,
  isActive: row.is_active === 1,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});
