import type { SessionSegment } from '@/types/models';
import { AppError } from '@/utils/errors';

export function segmentDurationMs(
  segment: Pick<SessionSegment, 'startedAtUtc' | 'endedAtUtc'>,
  now = new Date(),
): number {
  const start = new Date(segment.startedAtUtc).getTime();
  const end = segment.endedAtUtc ? new Date(segment.endedAtUtc).getTime() : now.getTime();
  if (!Number.isFinite(start) || !Number.isFinite(end))
    throw new AppError('El segmento contiene fechas inválidas.', 'INVALID_DATE');
  // A render can still hold the previous clock sample immediately after a new
  // open segment is persisted. That transient state is valid and represents
  // zero elapsed time; a closed segment ending before it starts is still bad
  // data and must remain visible as an error.
  if (!segment.endedAtUtc && end < start) return 0;
  if (end < start)
    throw new AppError('El segmento tiene una duración negativa.', 'NEGATIVE_DURATION');
  return end - start;
}

export function sessionDurationMs(
  segments: Pick<SessionSegment, 'startedAtUtc' | 'endedAtUtc'>[],
  now = new Date(),
): number {
  return segments.reduce((total, segment) => total + segmentDurationMs(segment, now), 0);
}

export function sessionDurationSeconds(
  segments: Pick<SessionSegment, 'startedAtUtc' | 'endedAtUtc'>[],
  now = new Date(),
): number {
  return Math.floor(sessionDurationMs(segments, now) / 1000);
}

export function intersectionMs(
  segmentStart: string,
  segmentEnd: string,
  rangeStart: string,
  rangeEnd: string,
): number {
  const start = Math.max(new Date(segmentStart).getTime(), new Date(rangeStart).getTime());
  const end = Math.min(new Date(segmentEnd).getTime(), new Date(rangeEnd).getTime());
  if (![start, end].every(Number.isFinite))
    throw new AppError('El intervalo contiene fechas inválidas.', 'INVALID_DATE');
  return Math.max(0, end - start);
}

export interface DaySlice {
  day: string;
  durationMs: number;
}

function dayKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function splitIntervalByLocalDay(startIso: string, endIso: string): DaySlice[] {
  let cursor = new Date(startIso);
  const end = new Date(endIso);
  if (!Number.isFinite(cursor.getTime()) || !Number.isFinite(end.getTime()) || end <= cursor) {
    throw new AppError('El intervalo debe tener una duración positiva.', 'INVALID_RANGE');
  }
  const slices: DaySlice[] = [];
  while (cursor < end) {
    const nextDay = new Date(cursor);
    nextDay.setHours(0, 0, 0, 0);
    nextDay.setDate(nextDay.getDate() + 1);
    const sliceEnd = nextDay < end ? nextDay : end;
    slices.push({ day: dayKey(cursor), durationMs: sliceEnd.getTime() - cursor.getTime() });
    cursor = sliceEnd;
  }
  return slices;
}
