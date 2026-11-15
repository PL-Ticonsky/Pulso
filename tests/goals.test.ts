import { describe, expect, it } from '@jest/globals';

import {
  calculateGoalProgress,
  goalPeriodRange,
  goalProgressStatus,
  goalSubperiods,
  localDateKey,
} from '@/features/goals/goalEngine';

describe('motor de metas', () => {
  it('calcula progreso, restante y límite visual', () => {
    expect(calculateGoalProgress(900, 3600)).toEqual({
      elapsedSeconds: 900,
      targetSeconds: 3600,
      remainingSeconds: 2700,
      percentage: 25,
      completed: false,
    });
    expect(calculateGoalProgress(5400, 3600)).toMatchObject({
      remainingSeconds: 0,
      percentage: 150,
      completed: true,
    });
    expect(calculateGoalProgress(0, 3600)).toMatchObject({
      elapsedSeconds: 0,
      remainingSeconds: 3600,
      percentage: 0,
      completed: false,
    });
  });

  it('construye rangos diarios locales como intervalos semiabiertos', () => {
    const now = new Date(2026, 6, 27, 13, 45);
    const range = goalPeriodRange('daily', now);
    expect(range.startUtc).toBe(new Date(2026, 6, 27).toISOString());
    expect(range.endUtc).toBe(new Date(2026, 6, 28).toISOString());
  });

  it('respeta el primer día de una semana que cruza mes', () => {
    const sunday = new Date(2026, 7, 2, 12);
    expect(goalPeriodRange('weekly', sunday, 'monday').startUtc).toBe(
      new Date(2026, 6, 27).toISOString(),
    );
    expect(goalPeriodRange('weekly', sunday, 'sunday').startUtc).toBe(
      new Date(2026, 7, 2).toISOString(),
    );
  });

  it('calcula el mes calendario y claves locales estables', () => {
    const leapFebruary = new Date(2028, 1, 29, 23, 59);
    const range = goalPeriodRange('monthly', leapFebruary);
    expect(range.startUtc).toBe(new Date(2028, 1, 1).toISOString());
    expect(range.endUtc).toBe(new Date(2028, 2, 1).toISOString());
    expect(localDateKey(leapFebruary)).toBe('2028-02-29');
  });

  it('respeta DST al construir un día local de 23 horas', () => {
    const springForward = new Date(2026, 2, 8, 12);
    const range = goalPeriodRange('daily', springForward);
    expect(new Date(range.endUtc).getTime() - new Date(range.startUtc).getTime()).toBe(
      23 * 3_600_000,
    );
  });

  it('clasifica alcanzada y superada sin agregar porcentajes engañosos', () => {
    expect(goalProgressStatus(calculateGoalProgress(3_600, 3_600))).toBe('reached');
    expect(goalProgressStatus(calculateGoalProgress(3_601, 3_600))).toBe('exceeded');
  });

  it('genera subperiodos diarios para un rango personalizado que cruza año', () => {
    const values = goalSubperiods(
      'daily',
      {
        startUtc: new Date(2026, 11, 31).toISOString(),
        endUtc: new Date(2027, 0, 2).toISOString(),
      },
      'monday',
    );
    expect(values).toHaveLength(2);
    expect(values[0]?.startUtc).toBe(new Date(2026, 11, 31).toISOString());
  });
});
