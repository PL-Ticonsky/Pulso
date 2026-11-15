import { getCalendars, getLocales } from 'expo-localization';

export const getTimeZone = (): string => getCalendars()[0]?.timeZone ?? 'UTC';
export const getLocale = (): string => getLocales()[0]?.languageTag ?? 'es-CO';

export function toUtcIso(date: Date): string {
  if (Number.isNaN(date.getTime())) throw new Error('Fecha inválida');
  return date.toISOString();
}

export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function formatCompactDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  return hours > 0 ? `${hours} h ${minutes} min` : `${minutes} min`;
}

export function formatLocalDateTime(iso: string, use24Hour = true): string {
  return new Intl.DateTimeFormat(getLocale(), {
    dateStyle: 'medium',
    timeStyle: 'short',
    hour12: !use24Hour,
  }).format(new Date(iso));
}

export function formatLocalTime(iso: string, use24Hour = true): string {
  return new Intl.DateTimeFormat(getLocale(), {
    hour: '2-digit',
    minute: '2-digit',
    hour12: !use24Hour,
  }).format(new Date(iso));
}

export function startOfLocalDay(date: Date): Date {
  const value = new Date(date);
  value.setHours(0, 0, 0, 0);
  return value;
}

export function endOfLocalDayExclusive(date: Date): Date {
  const value = startOfLocalDay(date);
  value.setDate(value.getDate() + 1);
  return value;
}

export function localDayKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
