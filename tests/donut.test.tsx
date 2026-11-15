import { describe, expect, it, jest } from '@jest/globals';
import { render } from '@testing-library/react-native';

jest.mock('@/theme/useAppTheme', () => ({
  useAppTheme: () => ({
    colors: {
      accent: '#FFFFFF',
      surfaceMuted: '#0A0A0A',
      text: '#FFFFFF',
      textMuted: '#8E9192',
    },
  }),
}));

import { buildDonutSegments, CategoryDonutChart } from '@/features/analytics/Charts';

describe('geometría del donut', () => {
  it('maneja cero datos sin segmentos', () => {
    expect(buildDonutSegments([])).toEqual([]);
    expect(
      buildDonutSegments([{ id: 'empty', name: 'Vacío', durationSeconds: 0, percentage: 0 }]),
    ).toEqual([]);
  });

  it('maneja una categoría como círculo completo', () => {
    expect(
      buildDonutSegments([
        { id: 'archived', name: 'Archivada', durationSeconds: 37, percentage: 100 },
      ])[0],
    ).toMatchObject({ startFraction: 0, fraction: 1 });
  });

  it('normaliza segmentos positivos, contiguos y completos', () => {
    const segments = buildDonutSegments([
      { id: 'a', name: 'A', durationSeconds: 60, percentage: 60 },
      { id: 'b', name: 'B', durationSeconds: 40, percentage: 40 },
      { id: 'empty', name: 'Vacío', durationSeconds: 0, percentage: 0 },
    ]);
    expect(segments).toHaveLength(2);
    expect(segments[0]).toMatchObject({ startFraction: 0, fraction: 0.6 });
    expect(segments[1]).toMatchObject({ startFraction: 0.6, fraction: 0.4 });
    expect(segments.reduce((sum, item) => sum + item.fraction, 0)).toBeCloseTo(1);
  });

  it('no acumula error visible con muchas categorías y porcentajes periódicos', () => {
    const segments = buildDonutSegments(
      Array.from({ length: 7 }, (_, index) => ({
        id: String(index),
        name: `Categoría ${index}`,
        durationSeconds: 1,
        percentage: 100 / 7,
      })),
    );
    expect(segments).toHaveLength(7);
    expect(segments.at(-1)!.startFraction + segments.at(-1)!.fraction).toBeCloseTo(1);
  });

  it('expone categoría, porcentaje y duración como alternativa accesible exacta', async () => {
    const view = await render(
      <CategoryDonutChart
        items={[
          {
            id: 'archived',
            name: 'Archivada',
            color: '#6366F1',
            durationSeconds: 3660,
            percentage: 100,
          },
        ]}
      />,
    );
    expect(
      view.getByLabelText('Tiempo por categoría: Archivada, 100 por ciento, 1 h 1 min'),
    ).toBeTruthy();
    expect(view.getByText('100% · 1 h 1 min')).toBeTruthy();
  });
});
