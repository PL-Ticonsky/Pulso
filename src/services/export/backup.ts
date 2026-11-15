import { z } from 'zod';

import { getDatabase } from '@/database/database';
import {
  type ActivityRow,
  type CategoryRow,
  type GoalRow,
  type SegmentRow,
  type SessionRow,
  mapActivity,
  mapCategory,
  mapGoal,
  mapSegment,
  mapSession,
} from '@/database/mappers';
import { getAllSettings } from '@/database/repositories/settingsRepository';
import { BRAND } from '@/constants/brand';
import type { BackupPayload } from '@/types/models';
import { AppError } from '@/utils/errors';

const iso = z
  .string()
  .refine((value) => Number.isFinite(new Date(value).getTime()), 'Fecha inválida');
const categorySchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1),
  color: z.string().min(1),
  icon: z.string().min(1),
  sortOrder: z.number(),
  isArchived: z.boolean(),
  createdAt: iso,
  updatedAt: iso,
});
const activitySchema = z.object({
  id: z.string().min(1),
  categoryId: z.string().min(1),
  name: z.string().trim().min(1),
  description: z.string().nullable(),
  sortOrder: z.number(),
  isArchived: z.boolean(),
  createdAt: iso,
  updatedAt: iso,
});
const sessionSchema = z.object({
  id: z.string().min(1),
  activityId: z.string().min(1),
  startedAtUtc: iso,
  endedAtUtc: iso.nullable(),
  status: z.enum(['running', 'paused', 'completed']),
  notes: z.string().nullable(),
  entryType: z.enum(['timer', 'manual']),
  createdAt: iso,
  updatedAt: iso,
});
const segmentSchema = z.object({
  id: z.string().min(1),
  sessionId: z.string().min(1),
  startedAtUtc: iso,
  endedAtUtc: iso.nullable(),
  timeZone: z.string().min(1),
  createdAt: iso,
  updatedAt: iso,
});
const localDate = z.string().refine((value) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}, 'Fecha local inválida');
const goalSchema = z.object({
  id: z.string().min(1),
  activityId: z.string().min(1),
  periodType: z.enum(['daily', 'weekly', 'monthly']),
  targetSeconds: z.number().int().positive(),
  startsOn: localDate,
  endsOn: localDate.nullable(),
  isActive: z.boolean(),
  createdAt: iso,
  updatedAt: iso,
});
const backupV1Schema = z.object({
  formatVersion: z.literal(1),
  createdAtUtc: iso,
  appVersion: z.string(),
  categories: z.array(categorySchema),
  activities: z.array(activitySchema),
  sessions: z.array(sessionSchema),
  segments: z.array(segmentSchema),
  settings: z.record(z.string(), z.string()),
});
const backupV2Schema = backupV1Schema.omit({ formatVersion: true }).extend({
  formatVersion: z.literal(2),
  goals: z.array(goalSchema),
});
const backupSchema = z.union([backupV1Schema, backupV2Schema]);

export interface BackupSummary {
  categories: number;
  activities: number;
  goals: number;
  sessions: number;
  segments: number;
  createdAtUtc: string;
}

export async function createBackup(): Promise<BackupPayload> {
  const db = await getDatabase();
  const [categoryRows, activityRows, goalRows, sessionRows, segmentRows, settings] =
    await Promise.all([
      db.getAllAsync<CategoryRow>('SELECT * FROM categories'),
      db.getAllAsync<ActivityRow>('SELECT * FROM activities'),
      db.getAllAsync<GoalRow>('SELECT * FROM activity_goals'),
      db.getAllAsync<SessionRow>('SELECT * FROM sessions'),
      db.getAllAsync<SegmentRow>('SELECT * FROM session_segments'),
      getAllSettings(),
    ]);
  return {
    formatVersion: BRAND.backupVersion,
    createdAtUtc: new Date().toISOString(),
    appVersion: BRAND.version,
    categories: categoryRows.map(mapCategory),
    activities: activityRows.map(mapActivity),
    goals: goalRows.map(mapGoal),
    sessions: sessionRows.map(mapSession),
    segments: segmentRows.map(mapSegment),
    settings: Object.fromEntries(
      Object.entries(settings).filter(
        ([key]) => key !== 'active_notification_id' && key !== 'active_reminder_id',
      ),
    ),
  };
}

export function serializeBackup(payload: BackupPayload): string {
  return JSON.stringify(payload, null, 2);
}

export function validateBackup(input: unknown): BackupPayload {
  const result = backupSchema.safeParse(input);
  if (!result.success)
    throw new AppError(
      'El archivo no es un respaldo válido de Pulso.',
      'INVALID_BACKUP',
      result.error,
    );
  const payload: BackupPayload =
    result.data.formatVersion === 1
      ? { ...result.data, formatVersion: 2, goals: [] }
      : (result.data as BackupPayload);
  const categoryIds = new Set(payload.categories.map((item) => item.id));
  const activityIds = new Set(payload.activities.map((item) => item.id));
  const sessionIds = new Set(payload.sessions.map((item) => item.id));
  const timestamp = (value: string) => new Date(value).getTime();
  const ensureUniqueIds = (ids: string[], entity: string) => {
    if (new Set(ids).size !== ids.length)
      throw new AppError(`El respaldo contiene IDs duplicados en ${entity}.`, 'DUPLICATE_IDS');
  };
  ensureUniqueIds(
    payload.categories.map((item) => item.id),
    'categorías',
  );
  ensureUniqueIds(
    payload.activities.map((item) => item.id),
    'actividades',
  );
  ensureUniqueIds(
    payload.goals.map((item) => item.id),
    'metas',
  );
  ensureUniqueIds(
    payload.sessions.map((item) => item.id),
    'sesiones',
  );
  ensureUniqueIds(
    payload.segments.map((item) => item.id),
    'segmentos',
  );
  if (
    payload.activities.some((item) => !categoryIds.has(item.categoryId)) ||
    payload.goals.some((item) => !activityIds.has(item.activityId)) ||
    payload.sessions.some((item) => !activityIds.has(item.activityId)) ||
    payload.segments.some((item) => !sessionIds.has(item.sessionId))
  ) {
    throw new AppError('El respaldo contiene relaciones incompletas.', 'INVALID_BACKUP_REFERENCES');
  }
  const activeGoalKeys = payload.goals
    .filter((item) => item.isActive)
    .map((item) => `${item.activityId}:${item.periodType}`);
  if (new Set(activeGoalKeys).size !== activeGoalKeys.length)
    throw new AppError('El respaldo contiene metas activas duplicadas.', 'DUPLICATE_ACTIVE_GOALS');
  if (
    payload.goals.some(
      (item) =>
        (item.endsOn !== null && item.endsOn < item.startsOn) ||
        (item.isActive && item.endsOn !== null),
    )
  )
    throw new AppError('El respaldo contiene vigencias de metas inválidas.', 'INVALID_GOAL_RANGE');
  if (payload.sessions.filter((item) => item.status !== 'completed').length > 1) {
    throw new AppError(
      'El respaldo contiene más de una sesión activa.',
      'MULTIPLE_ACTIVE_SESSIONS',
    );
  }
  for (const session of payload.sessions) {
    const completed = session.status === 'completed';
    if (
      (completed && !session.endedAtUtc) ||
      (!completed && session.endedAtUtc) ||
      (session.endedAtUtc !== null &&
        timestamp(session.endedAtUtc) <= timestamp(session.startedAtUtc))
    )
      throw new AppError(
        'El respaldo contiene sesiones con estado o rango inválido.',
        'INVALID_SESSION',
      );

    const segments = payload.segments
      .filter((segment) => segment.sessionId === session.id)
      .sort((left, right) => timestamp(left.startedAtUtc) - timestamp(right.startedAtUtc));
    const openSegments = segments.filter((segment) => segment.endedAtUtc === null).length;
    if (
      segments.length === 0 ||
      (session.status === 'running' ? openSegments !== 1 : openSegments !== 0)
    )
      throw new AppError(
        'El respaldo contiene sesiones y segmentos incoherentes.',
        'INVALID_SESSION_SEGMENTS',
      );
    for (let index = 0; index < segments.length; index += 1) {
      const segment = segments[index]!;
      const previous = segments[index - 1];
      if (
        timestamp(segment.startedAtUtc) < timestamp(session.startedAtUtc) ||
        (session.endedAtUtc !== null &&
          (segment.endedAtUtc === null ||
            timestamp(segment.endedAtUtc) > timestamp(session.endedAtUtc))) ||
        (previous?.endedAtUtc && timestamp(segment.startedAtUtc) < timestamp(previous.endedAtUtc))
      )
        throw new AppError(
          'El respaldo contiene segmentos fuera de rango o solapados.',
          'INVALID_SESSION_SEGMENTS',
        );
    }
  }
  for (const segment of payload.segments) {
    if (segment.endedAtUtc && timestamp(segment.endedAtUtc) <= timestamp(segment.startedAtUtc)) {
      throw new AppError(
        'El respaldo contiene segmentos con duración inválida.',
        'INVALID_BACKUP_RANGE',
      );
    }
  }
  return payload;
}

export function parseBackup(json: string): BackupPayload {
  try {
    return validateBackup(JSON.parse(json) as unknown);
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError('El archivo no contiene JSON válido.', 'INVALID_JSON', error);
  }
}

export function summarizeBackup(payload: BackupPayload): BackupSummary {
  return {
    categories: payload.categories.length,
    activities: payload.activities.length,
    goals: payload.goals.length,
    sessions: payload.sessions.length,
    segments: payload.segments.length,
    createdAtUtc: payload.createdAtUtc,
  };
}

export async function restoreBackup(
  payload: BackupPayload,
  mode: 'replace' | 'merge',
): Promise<void> {
  validateBackup(payload);
  const db = await getDatabase();
  await db.withExclusiveTransactionAsync(async (transaction) => {
    if (mode === 'replace') {
      await transaction.execAsync(
        'DELETE FROM session_segments; DELETE FROM sessions; DELETE FROM activity_goals; DELETE FROM activities; DELETE FROM categories; DELETE FROM settings;',
      );
    }
    const verb = mode === 'merge' ? 'INSERT OR IGNORE' : 'INSERT';
    for (const item of payload.categories)
      await transaction.runAsync(
        `${verb} INTO categories (id, name, color, icon, sort_order, is_archived, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          item.id,
          item.name,
          item.color,
          item.icon,
          item.sortOrder,
          item.isArchived ? 1 : 0,
          item.createdAt,
          item.updatedAt,
        ],
      );
    for (const item of payload.activities)
      await transaction.runAsync(
        `${verb} INTO activities (id, category_id, name, description, sort_order, is_archived, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          item.id,
          item.categoryId,
          item.name,
          item.description,
          item.sortOrder,
          item.isArchived ? 1 : 0,
          item.createdAt,
          item.updatedAt,
        ],
      );
    for (const item of payload.goals)
      await transaction.runAsync(
        `${verb} INTO activity_goals
       (id, activity_id, period_type, target_seconds, starts_on, ends_on, is_active, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          item.id,
          item.activityId,
          item.periodType,
          item.targetSeconds,
          item.startsOn,
          item.endsOn,
          item.isActive ? 1 : 0,
          item.createdAt,
          item.updatedAt,
        ],
      );
    for (const item of payload.sessions)
      await transaction.runAsync(
        `${verb} INTO sessions
       (id, activity_id, started_at_utc, ended_at_utc, status, notes, entry_type, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          item.id,
          item.activityId,
          item.startedAtUtc,
          item.endedAtUtc,
          item.status,
          item.notes,
          item.entryType,
          item.createdAt,
          item.updatedAt,
        ],
      );
    for (const item of payload.segments)
      await transaction.runAsync(
        `${verb} INTO session_segments
       (id, session_id, started_at_utc, ended_at_utc, time_zone, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          item.id,
          item.sessionId,
          item.startedAtUtc,
          item.endedAtUtc,
          item.timeZone,
          item.createdAt,
          item.updatedAt,
        ],
      );
    for (const [key, value] of Object.entries(payload.settings).filter(
      ([key]) => key !== 'active_notification_id' && key !== 'active_reminder_id',
    ))
      await transaction.runAsync(
        `${verb} INTO settings (key, value, updated_at) VALUES (?, ?, ?)`,
        [key, value, new Date().toISOString()],
      );
    await transaction.runAsync(
      `INSERT OR REPLACE INTO settings (key, value, updated_at) VALUES ('seed_complete', '1', ?)`,
      [new Date().toISOString()],
    );
  });
}
