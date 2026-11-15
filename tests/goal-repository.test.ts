import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import type { SQLiteDatabase } from 'expo-sqlite';

let mockDatabase: SQLiteDatabase;

jest.mock('@/database/database', () => ({
  getDatabase: () => Promise.resolve(mockDatabase),
}));

jest.mock('expo-crypto', () => ({ randomUUID: () => 'new-goal-id' }));

import {
  getActivityTrackedSeconds,
  replaceActivityGoal,
} from '@/database/repositories/goalRepository';
import { migration002 } from '@/database/migrations/002_goals';

describe('repositorio de metas', () => {
  beforeEach(() => {
    mockDatabase = {} as SQLiteDatabase;
  });

  it('suma segmentos cerrados y activos, excluye pausas y recorta el periodo', async () => {
    mockDatabase = {
      getAllAsync: async () => [
        {
          started_at_utc: '2026-01-01T09:30:00.000Z',
          ended_at_utc: '2026-01-01T10:30:00.000Z',
        },
        {
          started_at_utc: '2026-01-01T11:00:00.000Z',
          ended_at_utc: null,
        },
      ],
    } as unknown as SQLiteDatabase;

    await expect(
      getActivityTrackedSeconds(
        'activity',
        {
          startUtc: '2026-01-01T10:00:00.000Z',
          endUtc: '2026-01-01T12:00:00.000Z',
        },
        new Date('2026-01-01T11:15:00.000Z'),
      ),
    ).resolves.toBe(2700);
  });

  it('archiva la versión anterior e inserta otra en una transacción', async () => {
    const writes: string[] = [];
    const values: unknown[][] = [];
    const transaction = {
      getFirstAsync: async (sql: string) =>
        sql.includes('FROM activities')
          ? { id: 'activity' }
          : {
              id: 'old-goal',
              activity_id: 'activity',
              period_type: 'daily',
              target_seconds: 3600,
            },
      runAsync: async (sql: string, params: unknown[] = []) => {
        writes.push(sql.trim().split(/\s+/).slice(0, 3).join(' '));
        values.push(params);
        return { changes: 1, lastInsertRowId: 0 };
      },
    } as unknown as SQLiteDatabase;
    mockDatabase = {
      withExclusiveTransactionAsync: async (operation: (db: SQLiteDatabase) => Promise<void>) =>
        operation(transaction),
    } as unknown as SQLiteDatabase;

    await replaceActivityGoal({
      activityId: 'activity',
      periodType: 'daily',
      targetSeconds: 7200,
      effectiveDate: new Date(2026, 0, 2),
    });

    expect(writes).toEqual(['UPDATE activity_goals SET', 'INSERT INTO activity_goals']);
    expect(values[0]?.[0]).toBe('2026-01-02');
    expect(values[1]).toContain(7200);
  });

  it('protege en SQLite una sola meta activa por actividad y periodo', () => {
    expect(migration002).toContain(
      'CREATE UNIQUE INDEX IF NOT EXISTS idx_one_active_goal_per_period',
    );
    expect(migration002).toContain('WHERE is_active = 1');
  });

  it('incluye el historial de una actividad archivada porque no filtra el catálogo', async () => {
    let sql = '';
    mockDatabase = {
      getAllAsync: async (statement: string) => {
        sql = statement;
        return [
          {
            started_at_utc: '2026-01-01T10:00:00.000Z',
            ended_at_utc: '2026-01-01T11:00:00.000Z',
          },
        ];
      },
    } as unknown as SQLiteDatabase;

    await expect(
      getActivityTrackedSeconds(
        'archived-activity',
        { startUtc: '2026-01-01T00:00:00.000Z', endUtc: '2026-01-02T00:00:00.000Z' },
        new Date('2026-01-01T12:00:00.000Z'),
      ),
    ).resolves.toBe(3600);
    expect(sql).not.toContain('is_archived');
  });
});
