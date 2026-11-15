import { describe, expect, it } from '@jest/globals';

import {
  intersectionMs,
  sessionDurationSeconds,
  splitIntervalByLocalDay,
} from '@/features/timer/engine';
import { formatDuration } from '@/utils/date';

const segment = (start: string, end: string | null) => ({
  id: start,
  sessionId: 'session',
  startedAtUtc: start,
  endedAtUtc: end,
  timeZone: 'America/New_York',
  createdAt: start,
  updatedAt: end ?? start,
});

describe('motor temporal basado en timestamps', () => {
  it('formatea primer segundo, más de una hora y más de 24 horas sin reiniciar', () => {
    expect(formatDuration(1)).toBe('00:00:01');
    expect(formatDuration(5_025)).toBe('01:23:45');
    expect(formatDuration(97_509)).toBe('27:05:09');
  });
  it('calcula una sesión activa con un reloj falso', () => {
    const now = new Date('2026-01-01T13:00:00.000Z');
    expect(sessionDurationSeconds([segment('2026-01-01T12:00:00.000Z', null)], now)).toBe(3600);
  });

  it('acepta un inicio manual en el pasado', () => {
    expect(
      sessionDurationSeconds(
        [segment('2026-01-01T10:30:00.000Z', null)],
        new Date('2026-01-01T12:00:00.000Z'),
      ),
    ).toBe(5400);
  });

  it('no cuenta el periodo pausado y suma varios segmentos al reanudar', () => {
    const segments = [
      segment('2026-01-01T10:00:00.000Z', '2026-01-01T10:30:00.000Z'),
      segment('2026-01-01T11:00:00.000Z', null),
    ];
    expect(sessionDurationSeconds(segments, new Date('2026-01-01T11:45:00.000Z'))).toBe(4500);
  });

  it('reconstruye lo ocurrido en segundo plano o tras reabrir sin ticks intermedios', () => {
    const open = [segment('2026-01-01T10:00:00.000Z', null)];
    expect(sessionDurationSeconds(open, new Date('2026-01-01T10:05:00.000Z'))).toBe(300);
    expect(sessionDurationSeconds(open, new Date('2026-01-01T12:05:00.000Z'))).toBe(7500);
  });

  it('tolera el reloj de render anterior al crear o reanudar un segmento abierto', () => {
    const justStarted = [segment('2026-01-01T12:00:00.010Z', null)];
    expect(sessionDurationSeconds(justStarted, new Date('2026-01-01T12:00:00.000Z'))).toBe(0);
  });

  it('reparte correctamente una sesión que cruza medianoche', () => {
    const slices = splitIntervalByLocalDay('2026-01-06T04:30:00.000Z', '2026-01-06T06:00:00.000Z');
    expect(slices).toEqual([
      { day: '2026-01-05', durationMs: 30 * 60_000 },
      { day: '2026-01-06', durationMs: 60 * 60_000 },
    ]);
  });

  it('reparte sesiones de varios días', () => {
    const slices = splitIntervalByLocalDay('2026-01-01T17:00:00.000Z', '2026-01-04T17:00:00.000Z');
    expect(slices).toHaveLength(4);
    expect(slices.reduce((sum, item) => sum + item.durationMs, 0)).toBe(72 * 3_600_000);
  });

  it('recorta un segmento parcialmente incluido', () => {
    expect(
      intersectionMs(
        '2026-01-01T09:00:00.000Z',
        '2026-01-01T12:00:00.000Z',
        '2026-01-01T10:00:00.000Z',
        '2026-01-01T11:00:00.000Z',
      ),
    ).toBe(3_600_000);
  });

  it('maneja el cambio de día durante una sesión activa al cerrar el intervalo', () => {
    const slices = splitIntervalByLocalDay('2026-02-02T04:55:00.000Z', '2026-02-02T05:05:00.000Z');
    expect(slices.map((item) => item.durationMs)).toEqual([300_000, 300_000]);
  });

  it('respeta DST: el día del salto de primavera tiene 23 horas', () => {
    const slices = splitIntervalByLocalDay('2026-03-08T05:00:00.000Z', '2026-03-09T04:00:00.000Z');
    expect(slices).toEqual([{ day: '2026-03-08', durationMs: 23 * 3_600_000 }]);
  });

  it('rechaza duraciones negativas y datos inválidos', () => {
    expect(() =>
      sessionDurationSeconds([segment('2026-01-01T12:00:00.000Z', '2026-01-01T11:00:00.000Z')]),
    ).toThrow('negativa');
    expect(() => splitIntervalByLocalDay('invalida', '2026-01-01T11:00:00.000Z')).toThrow(
      'positiva',
    );
  });
});
