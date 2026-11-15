import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import type { SQLiteDatabase } from 'expo-sqlite';

let mockDatabase: SQLiteDatabase;

jest.mock('@/database/database', () => ({
  getDatabase: () => Promise.resolve(mockDatabase),
}));

jest.mock('expo-crypto', () => ({ randomUUID: () => '00000000-0000-4000-8000-000000000001' }));
jest.mock('expo-localization', () => ({
  getCalendars: () => [{ timeZone: 'America/New_York' }],
  getLocales: () => [{ languageTag: 'es-CO' }],
}));

import { startSession } from '@/database/repositories/sessionRepository';
import { restoreBackup } from '@/services/export/backup';
import type { BackupPayload } from '@/types/models';

const payload: BackupPayload = {
  formatVersion: 2,
  createdAtUtc: '2026-01-01T00:00:00.000Z',
  appVersion: '1.0.0',
  settings: {},
  categories: [
    {
      id: 'c1',
      name: 'Estudio',
      color: '#fff',
      icon: 'book',
      sortOrder: 0,
      isArchived: false,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
  ],
  activities: [
    {
      id: 'a1',
      categoryId: 'c1',
      name: 'Lectura',
      description: null,
      sortOrder: 0,
      isArchived: false,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
  ],
  goals: [],
  sessions: [],
  segments: [],
};

describe('garantías transaccionales de repositorio', () => {
  beforeEach(() => {
    mockDatabase = {} as SQLiteDatabase;
  });

  it('previene una segunda sesión activa dentro de la transacción', async () => {
    let writes = 0;
    const transaction = {
      getFirstAsync: async () => ({ id: 'sesion-existente' }),
      runAsync: async () => {
        writes += 1;
        return { changes: 1, lastInsertRowId: 0 };
      },
    } as unknown as SQLiteDatabase;
    mockDatabase = {
      withExclusiveTransactionAsync: async (operation: (db: SQLiteDatabase) => Promise<void>) =>
        operation(transaction),
    } as unknown as SQLiteDatabase;

    await expect(startSession('actividad', new Date('2026-01-01T10:00:00.000Z'))).rejects.toThrow(
      'Ya existe',
    );
    expect(writes).toBe(0);
  });

  it('una restauración fallida revierte el reemplazo completo', async () => {
    const records = ['dato-existente'];
    const transaction = {
      execAsync: async () => {
        records.length = 0;
      },
      runAsync: async (sql: string) => {
        if (sql.includes('INTO categories')) {
          records.push('categoria-importada');
          return { changes: 1, lastInsertRowId: 0 };
        }
        if (sql.includes('INTO activities')) throw new Error('fallo simulado de escritura');
        return { changes: 1, lastInsertRowId: 0 };
      },
    } as unknown as SQLiteDatabase;
    mockDatabase = {
      withExclusiveTransactionAsync: async (operation: (db: SQLiteDatabase) => Promise<void>) => {
        const snapshot = [...records];
        try {
          await operation(transaction);
        } catch (error) {
          records.splice(0, records.length, ...snapshot);
          throw error;
        }
      },
    } as unknown as SQLiteDatabase;

    await expect(restoreBackup(payload, 'replace')).rejects.toThrow('fallo simulado');
    expect(records).toEqual(['dato-existente']);
  });

  it('emite SQL con un placeholder por valor al restaurar catálogo y metas', async () => {
    const statements: { sql: string; values: unknown[] }[] = [];
    const transaction = {
      execAsync: async () => undefined,
      runAsync: async (sql: string, values: unknown[] = []) => {
        statements.push({ sql, values });
        return { changes: 1, lastInsertRowId: 0 };
      },
    } as unknown as SQLiteDatabase;
    mockDatabase = {
      withExclusiveTransactionAsync: async (operation: (db: SQLiteDatabase) => Promise<void>) =>
        operation(transaction),
    } as unknown as SQLiteDatabase;

    await restoreBackup(
      {
        ...payload,
        goals: [
          {
            id: 'goal-1',
            activityId: 'a1',
            periodType: 'weekly',
            targetSeconds: 7200,
            startsOn: '2026-01-01',
            endsOn: null,
            isActive: true,
            createdAt: '2026-01-01T00:00:00.000Z',
            updatedAt: '2026-01-01T00:00:00.000Z',
          },
        ],
      },
      'replace',
    );

    for (const statement of statements) {
      expect(statement.sql.match(/\?/g)?.length ?? 0).toBe(statement.values.length);
    }
    expect(statements.some((item) => item.sql.includes('INTO activity_goals'))).toBe(true);
  });
});
