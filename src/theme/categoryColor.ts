const FALLBACK = '#6366F1';

function channel(value: string): number {
  return Number.parseInt(value, 16);
}

export function normalizeCategoryColor(value?: string | null): string {
  if (!value) return FALLBACK;
  const raw = value.trim();
  const expanded = /^#[0-9a-f]{3}$/i.test(raw)
    ? `#${raw[1]}${raw[1]}${raw[2]}${raw[2]}${raw[3]}${raw[3]}`
    : raw;
  if (!/^#[0-9a-f]{6}$/i.test(expanded)) return FALLBACK;
  return expanded.toUpperCase();
}

export function categoryAccentOnBlack(value?: string | null): string {
  const normalized = normalizeCategoryColor(value);
  let red = channel(normalized.slice(1, 3));
  let green = channel(normalized.slice(3, 5));
  let blue = channel(normalized.slice(5, 7));
  const luminance = (0.2126 * red + 0.7152 * green + 0.0722 * blue) / 255;
  if (luminance >= 0.34) return normalized;
  const mix = 0.42;
  red = Math.round(red + (255 - red) * mix);
  green = Math.round(green + (255 - green) * mix);
  blue = Math.round(blue + (255 - blue) * mix);
  return `#${[red, green, blue].map((item) => item.toString(16).padStart(2, '0')).join('')}`.toUpperCase();
}
