import { describe, expect, it } from '@jest/globals';

import { buildAnalytics, type AnalyticsSegment } from '@/features/analytics/analyticsEngine';

const makeSegment = (overrides: Partial<AnalyticsSegment> = {}): AnalyticsSegment => ({
  sessionId: 's1',
  activityId: 'a1',
  activityName: 'Lectura',
  categoryId: 'c1',
  categoryName: 'Estudio',
  categoryColor: '#2563EB',
  startedAtUtc: '2026-01-08T15:00:00.000Z',
  endedAtUtc: '2026-01-08T16:00:00.000Z',
  ...overrides,
});

describe('agregación analítica', () => {
  const range = { startUtc: '2026-01-08T05:00:00.000Z', endUtc: '2026-01-10T05:00:00.000Z' };

  it('agrega por categoría, actividad, sesión y día', () => {
    const data = buildAnalytics(
      [
        makeSegment(),
        makeSegment({
          sessionId: 's2',
          activityId: 'a2',
          activityName: 'Curso',
          startedAtUtc: '2026-01-09T15:00:00.000Z',
          endedAtUtc: '2026-01-09T17:00:00.000Z',
        }),
        makeSegment({
          sessionId: 's3',
          categoryId: 'c2',
          categoryName: 'Trabajo',
          activityId: 'a3',
          activityName: 'Desarrollo',
          startedAtUtc: '2026-01-09T18:00:00.000Z',
          endedAtUtc: '2026-01-09T19:00:00.000Z',
        }),
      ],
      range,
    );
    expect(data.totalSeconds).toBe(4 * 3600);
    expect(data.sessionCount).toBe(3);
    expect(data.categories[0]?.name).toBe('Estudio');
    expect(data.categories[0]?.durationSeconds).toBe(3 * 3600);
    expect(data.activities[0]?.name).toBe('Curso');
    expect(data.daily).toHaveLength(2);
  });

  it('compara con el periodo anterior equivalente', () => {
    const previous = makeSegment({
      startedAtUtc: '2026-01-06T15:00:00.000Z',
      endedAtUtc: '2026-01-06T15:30:00.000Z',
    });
    const data = buildAnalytics([makeSegment()], range, [previous]);
    expect(data.comparisonPercentage).toBe(100);
  });

  it('contabiliza solo la intersección del periodo', () => {
    const data = buildAnalytics(
      [
        makeSegment({
          startedAtUtc: '2026-01-08T04:30:00.000Z',
          endedAtUtc: '2026-01-08T05:30:00.000Z',
        }),
      ],
      range,
    );
    expect(data.totalSeconds).toBe(1800);
  });

  it('conserva categorías archivadas con historial y porcentajes exactos', () => {
    const data = buildAnalytics(
      [
        makeSegment({ categoryId: 'archived', categoryName: 'Archivada' }),
        makeSegment({
          sessionId: 's2',
          categoryId: 'active',
          categoryName: 'Activa',
          startedAtUtc: '2026-01-08T16:00:00.000Z',
          endedAtUtc: '2026-01-08T19:00:00.000Z',
        }),
      ],
      range,
    );
    expect(data.categories.map((item) => item.name)).toEqual(['Activa', 'Archivada']);
    expect(data.categories.map((item) => item.percentage)).toEqual([75, 25]);
    expect(data.categories.reduce((sum, item) => sum + item.durationSeconds, 0)).toBe(
      data.totalSeconds,
    );
  });

  it('calcula el promedio por días calendario durante DST', () => {
    const dstRange = {
      startUtc: new Date(2026, 2, 8).toISOString(),
      endUtc: new Date(2026, 2, 9).toISOString(),
    };
    const data = buildAnalytics(
      [
        makeSegment({
          startedAtUtc: dstRange.startUtc,
          endedAtUtc: dstRange.endUtc,
        }),
      ],
      dstRange,
    );
    expect(data.totalSeconds).toBe(23 * 3600);
    expect(data.averageDailySeconds).toBe(23 * 3600);
  });

  it('incluye días sin registros y detalle seleccionable por día', () => {
    const threeDays = {
      startUtc: '2026-01-08T05:00:00.000Z',
      endUtc: '2026-01-11T05:00:00.000Z',
    };
    const data = buildAnalytics([makeSegment()], threeDays);
    expect(data.daily).toHaveLength(3);
    expect(data.daily[0]).toMatchObject({ sessionCount: 1, topCategory: 'Estudio' });
    expect(data.daily[1]).toMatchObject({ durationSeconds: 0, sessionCount: 0, topCategory: null });
  });
});
