import { describe, expect, it } from '@jest/globals';

import { sessionsToCsv } from '@/services/export/csv';
import { parseBackup, validateBackup } from '@/services/export/backup';
import type { BackupPayload, BackupPayloadV1, SessionDetails } from '@/types/models';

const backup: BackupPayload = {
  formatVersion: 2,
  createdAtUtc: '2026-01-01T00:00:00.000Z',
  appVersion: '1.0.0',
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
  goals: [
    {
      id: 'goal1',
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
  sessions: [
    {
      id: 's1',
      activityId: 'a1',
      startedAtUtc: '2026-01-01T10:00:00.000Z',
      endedAtUtc: '2026-01-01T11:00:00.000Z',
      status: 'completed',
      notes: 'con, coma',
      entryType: 'manual',
      createdAt: '2026-01-01T10:00:00.000Z',
      updatedAt: '2026-01-01T11:00:00.000Z',
    },
  ],
  segments: [
    {
      id: 'g1',
      sessionId: 's1',
      startedAtUtc: '2026-01-01T10:00:00.000Z',
      endedAtUtc: '2026-01-01T11:00:00.000Z',
      timeZone: 'UTC',
      createdAt: '2026-01-01T10:00:00.000Z',
      updatedAt: '2026-01-01T11:00:00.000Z',
    },
  ],
  settings: { theme: 'system' },
};

describe('exportación y respaldos', () => {
  it('genera CSV con columnas, duración y escape correcto', () => {
    const session: SessionDetails = {
      ...backup.sessions[0]!,
      activityName: 'Lectura',
      categoryId: 'c1',
      categoryName: 'Estudio',
      categoryColor: '#fff',
      segments: backup.segments,
    };
    const csv = sessionsToCsv([session]);
    expect(csv).toContain('duracion_segundos');
    expect(csv).toContain(',3600,');
    expect(csv).toContain('"con, coma"');
  });

  it('valida un respaldo completo', () => {
    expect(validateBackup(backup)).toEqual(backup);
    expect(parseBackup(JSON.stringify(backup))).toEqual(backup);
  });

  it('migra respaldos v1 sin metas al formato v2', () => {
    const { goals: _goals, ...rest } = backup;
    const legacy: BackupPayloadV1 = { ...rest, formatVersion: 1 };
    expect(validateBackup(legacy)).toEqual({ ...legacy, formatVersion: 2, goals: [] });
  });

  it('rechaza versión, relaciones y rangos inválidos antes de restaurar', () => {
    expect(() => validateBackup({ ...backup, formatVersion: 3 })).toThrow('válido');
    expect(() =>
      validateBackup({
        ...backup,
        activities: [{ ...backup.activities[0]!, categoryId: 'missing' }],
      }),
    ).toThrow('relaciones');
    expect(() =>
      validateBackup({
        ...backup,
        segments: [{ ...backup.segments[0]!, endedAtUtc: '2026-01-01T09:00:00.000Z' }],
      }),
    ).toThrow('duración');
  });

  it('rechaza más de una sesión activa para prevenir dos temporizadores', () => {
    const active = { ...backup.sessions[0]!, endedAtUtc: null, status: 'running' as const };
    expect(() =>
      validateBackup({
        ...backup,
        sessions: [active, { ...active, id: 's2', status: 'paused' as const }],
      }),
    ).toThrow('más de una');
  });

  it('rechaza metas activas duplicadas para una actividad y periodo', () => {
    expect(() =>
      validateBackup({
        ...backup,
        goals: [...backup.goals, { ...backup.goals[0]!, id: 'goal2' }],
      }),
    ).toThrow('duplicadas');
  });

  it('rechaza IDs duplicados, vigencias incoherentes y estados de sesión inválidos', () => {
    expect(() =>
      validateBackup({
        ...backup,
        categories: [...backup.categories, { ...backup.categories[0]! }],
      }),
    ).toThrow('IDs duplicados');
    expect(() =>
      validateBackup({
        ...backup,
        goals: [{ ...backup.goals[0]!, endsOn: '2026-01-02', isActive: true }],
      }),
    ).toThrow('vigencias');
    expect(() =>
      validateBackup({
        ...backup,
        goals: [{ ...backup.goals[0]!, startsOn: '2026-02-30' }],
      }),
    ).toThrow('válido');
    expect(() =>
      validateBackup({
        ...backup,
        sessions: [
          { ...backup.sessions[0]!, status: 'running', endedAtUtc: backup.sessions[0]!.endedAtUtc },
        ],
      }),
    ).toThrow('estado');
  });

  it('rechaza sesiones sin segmentos, segmentos abiertos incoherentes y solapamientos', () => {
    expect(() => validateBackup({ ...backup, segments: [] })).toThrow('segmentos incoherentes');
    expect(() =>
      validateBackup({
        ...backup,
        sessions: [{ ...backup.sessions[0]!, endedAtUtc: null, status: 'paused' }],
        segments: [{ ...backup.segments[0]!, endedAtUtc: null }],
      }),
    ).toThrow('segmentos incoherentes');
    expect(() =>
      validateBackup({
        ...backup,
        segments: [
          backup.segments[0]!,
          {
            ...backup.segments[0]!,
            id: 'g2',
            startedAtUtc: '2026-01-01T10:30:00.000Z',
          },
        ],
      }),
    ).toThrow('solapados');
  });
});
