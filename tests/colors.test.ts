import { describe, expect, it } from '@jest/globals';

import { categoryAccentOnBlack, normalizeCategoryColor } from '@/theme/categoryColor';

describe('política de color de categoría', () => {
  it('normaliza hex y aplica fallback a categorías ausentes o inválidas', () => {
    expect(normalizeCategoryColor('#abc')).toBe('#AABBCC');
    expect(normalizeCategoryColor('no-color')).toBe('#6366F1');
    expect(normalizeCategoryColor()).toBe('#6366F1');
  });

  it('eleva el contraste de colores oscuros sin cambiar un acento legible', () => {
    expect(categoryAccentOnBlack('#000000')).not.toBe('#000000');
    expect(categoryAccentOnBlack('#F59E0B')).toBe('#F59E0B');
  });
});
