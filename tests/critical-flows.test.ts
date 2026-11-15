import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import type { SQLiteDatabase } from 'expo-sqlite';

import type { ActivityRow, CategoryRow, SegmentRow, SessionRow } from '@/database/mappers';

let mockDatabase: SQLiteDatabase;
let mockUuidCounter = 0;

jest.mock('@/database/database', () => ({ getDatabase: () => Promise.resolve(mockDatabase) }));
jest.mock('expo-crypto', () => ({ randomUUID: () => `uuid-${++mockUuidCounter}` }));
jest.mock('expo-localization', () => ({
  getCalendars: () => [{ timeZone: 'America/New_York' }],
  getLocales: () => [{ languageTag: 'es-CO' }],
}));

import { createActivity, createCategory } from '@/database/repositories/catalogRepository';
import {
  createManualSession,
  editCompletedSession,
  finishSession,
  getActiveSession,
  listSessions,
  pauseSession,
  resumeSession,
  startSession,
} from '@/database/repositories/sessionRepository';
import { buildAnalytics } from '@/features/analytics/analyticsEngine';
import { sessionDurationSeconds } from '@/features/timer/engine';
import { sessionsToCsv } from '@/services/export/csv';

class MemorySqlite {
  categories: CategoryRow[] = [];
  activities: ActivityRow[] = [];
  sessions: SessionRow[] = [];
  segments: SegmentRow[] = [];

  async withExclusiveTransactionAsync(
    operation: (db: SQLiteDatabase) => Promise<void>,
  ): Promise<void> {
    await operation(this as unknown as SQLiteDatabase);
  }

  async getFirstAsync<T>(sql: string, values: unknown[] = []): Promise<T | null> {
    if (sql.includes('SELECT id FROM sessions')) {
      return (this.sessions.find((item) => item.status !== 'completed') ?? null) as T | null;
    }
    if (sql.includes('FROM sessions WHERE id = ?')) {
      const candidate = this.sessions.find((item) => item.id === values[0]);
      const required = sql.includes("status = 'running'")
        ? 'running'
        : sql.includes("status = 'paused'")
          ? 'paused'
          : undefined;
      return (!required || candidate?.status === required ? (candidate ?? null) : null) as T | null;
    }
    if (sql.includes('FROM session_segments') && sql.includes('ended_at_utc IS NULL')) {
      return (this.segments.find(
        (item) => item.session_id === values[0] && item.ended_at_utc === null,
      ) ?? null) as T | null;
    }
    if (sql.includes('JOIN activities') && sql.includes("s.status IN ('running', 'paused')")) {
      const session = this.sessions.find((item) => item.status !== 'completed');
      return (session ? this.details(session) : null) as T | null;
    }
    if (sql.includes('JOIN activities') && sql.includes('WHERE s.id = ?')) {
      const session = this.sessions.find((item) => item.id === values[0]);
      return (session ? this.details(session) : null) as T | null;
    }
    return null;
  }

  async getAllAsync<T>(sql: string, values: unknown[] = []): Promise<T[]> {
    if (sql.includes('FROM session_segments WHERE session_id = ?')) {
      return this.segments.filter((item) => item.session_id === values[0]) as T[];
    }
    if (sql.includes('FROM sessions s') && sql.includes('JOIN activities')) {
      return this.sessions
        .filter((item) => item.status === 'completed')
        .map((item) => this.details(item)) as T[];
    }
    return [];
  }

  async runAsync(
    sql: string,
    values: unknown[] = [],
  ): Promise<{ changes: number; lastInsertRowId: number }> {
    if (sql.includes('INSERT INTO categories')) {
      this.categories.push({
        id: String(values[0]),
        name: String(values[1]),
        color: String(values[2]),
        icon: String(values[3]),
        sort_order: Number(values[4]),
        is_archived: 0,
        created_at: String(values[5]),
        updated_at: String(values[6]),
      });
    } else if (sql.includes('INSERT INTO activities')) {
      this.activities.push({
        id: String(values[0]),
        category_id: String(values[1]),
        name: String(values[2]),
        description: values[3] as string | null,
        sort_order: Number(values[4]),
        is_archived: 0,
        created_at: String(values[5]),
        updated_at: String(values[6]),
      });
    } else if (sql.includes('INSERT INTO sessions') && sql.includes("'running'")) {
      this.sessions.push({
        id: String(values[0]),
        activity_id: String(values[1]),
        started_at_utc: String(values[2]),
        ended_at_utc: null,
        status: 'running',
        notes: values[3] as string | null,
        entry_type: 'timer',
        created_at: String(values[4]),
        updated_at: String(values[5]),
      });
    } else if (sql.includes('INSERT INTO sessions') && sql.includes("'completed'")) {
      this.sessions.push({
        id: String(values[0]),
        activity_id: String(values[1]),
        started_at_utc: String(values[2]),
        ended_at_utc: String(values[3]),
        status: 'completed',
        notes: values[4] as string | null,
        entry_type: 'manual',
        created_at: String(values[5]),
        updated_at: String(values[6]),
      });
    } else if (sql.includes('INSERT INTO session_segments')) {
      const closed = values.length === 7;
      this.segments.push({
        id: String(values[0]),
        session_id: String(values[1]),
        started_at_utc: String(values[2]),
        ended_at_utc: closed ? String(values[3]) : null,
        time_zone: String(values[closed ? 4 : 3]),
        created_at: String(values[closed ? 5 : 4]),
        updated_at: String(values[closed ? 6 : 5]),
      });
    } else if (sql.startsWith('UPDATE session_segments SET ended_at_utc')) {
      const segment = this.segments.find((item) => item.id === values[2]);
      if (segment) {
        segment.ended_at_utc = String(values[0]);
        segment.updated_at = String(values[1]);
      }
    } else if (sql.includes("SET status = 'paused'")) {
      const session = this.sessions.find((item) => item.id === values[1]);
      if (session) session.status = 'paused';
    } else if (sql.includes("SET status = 'running'")) {
      const session = this.sessions.find(
        (item) => item.id === values[1] && item.status === 'paused',
      );
      if (!session) return { changes: 0, lastInsertRowId: 0 };
      session.status = 'running';
    } else if (sql.includes("SET status = 'completed'")) {
      const session = this.sessions.find((item) => item.id === values[2]);
      if (session) {
        session.status = 'completed';
        session.ended_at_utc = String(values[0]);
      }
    } else if (sql.startsWith('UPDATE sessions SET activity_id')) {
      const session = this.sessions.find((item) => item.id === values[5]);
      if (!session) return { changes: 0, lastInsertRowId: 0 };
      session.activity_id = String(values[0]);
      session.started_at_utc = String(values[1]);
      session.ended_at_utc = String(values[2]);
      session.notes = values[3] as string | null;
    } else if (sql.startsWith('DELETE FROM session_segments')) {
      this.segments = this.segments.filter((item) => item.session_id !== values[0]);
    }
    return { changes: 1, lastInsertRowId: 0 };
  }

  private details(session: SessionRow) {
    const activity = this.activities.find((item) => item.id === session.activity_id)!;
    const category = this.categories.find((item) => item.id === activity.category_id)!;
    return {
      ...session,
      activity_name: activity.name,
      category_id: category.id,
      category_name: category.name,
      category_color: category.color,
    };
  }
}

describe('flujo integrado de catálogo, temporizador, historial y análisis', () => {
  let memory: MemorySqlite;
  beforeEach(() => {
    memory = new MemorySqlite();
    mockDatabase = memory as unknown as SQLiteDatabase;
    mockUuidCounter = 0;
  });

  it('completa los flujos críticos sin esperar tiempo real', async () => {
    const category = await createCategory({
      name: 'Estudio',
      color: '#2563EB',
      icon: 'book-outline',
    });
    const activity = await createActivity({
      categoryId: category.id,
      name: 'Lectura',
      description: null,
    });
    const sessionId = await startSession(activity.id, new Date('2026-01-01T10:00:00.000Z'));
    expect((await getActiveSession())?.startedAtUtc).toBe('2026-01-01T10:00:00.000Z');

    await pauseSession(sessionId, new Date('2026-01-01T11:00:00.000Z'));
    await resumeSession(sessionId, new Date('2026-01-01T12:00:00.000Z'));
    await finishSession(sessionId, new Date('2026-01-01T13:00:00.000Z'));

    let history = await listSessions();
    expect(history).toHaveLength(1);
    expect(sessionDurationSeconds(history[0]!.segments)).toBe(7200);

    const analytics = buildAnalytics(
      history[0]!.segments.map((segment) => ({
        sessionId,
        activityId: activity.id,
        activityName: activity.name,
        categoryId: category.id,
        categoryName: category.name,
        categoryColor: category.color,
        startedAtUtc: segment.startedAtUtc,
        endedAtUtc: segment.endedAtUtc!,
      })),
      { startUtc: '2026-01-01T00:00:00.000Z', endUtc: '2026-01-02T00:00:00.000Z' },
    );
    expect(analytics.totalSeconds).toBe(7200);

    await editCompletedSession({
      id: sessionId,
      activityId: activity.id,
      start: new Date('2026-01-01T09:00:00.000Z'),
      end: new Date('2026-01-01T10:00:00.000Z'),
      notes: 'Corregida',
    });
    await createManualSession({
      activityId: activity.id,
      start: new Date('2026-01-01T14:00:00.000Z'),
      end: new Date('2026-01-01T15:00:00.000Z'),
      notes: 'Manual',
    });
    history = await listSessions();
    expect(history).toHaveLength(2);
    expect(history.find((item) => item.id === sessionId)?.notes).toBe('Corregida');
    expect(sessionsToCsv(history)).toContain('Manual');
  });
});
