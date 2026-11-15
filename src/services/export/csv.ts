import type { SessionDetails } from '@/types/models';
import { formatCompactDuration } from '@/utils/date';
import { sessionDurationSeconds } from '@/features/timer/engine';

function escapeCsv(value: string | number | null): string {
  const text = value === null ? '' : String(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function sessionsToCsv(sessions: SessionDetails[]): string {
  const header = [
    'id_sesion',
    'categoria',
    'actividad',
    'inicio_utc',
    'fin_utc',
    'duracion_segundos',
    'duracion',
    'tipo_registro',
    'nota',
  ];
  const lines = sessions.map((session) => {
    const seconds = sessionDurationSeconds(
      session.segments,
      new Date(session.endedAtUtc ?? Date.now()),
    );
    return [
      session.id,
      session.categoryName,
      session.activityName,
      session.startedAtUtc,
      session.endedAtUtc,
      seconds,
      formatCompactDuration(seconds),
      session.entryType,
      session.notes,
    ]
      .map(escapeCsv)
      .join(',');
  });
  return `\uFEFF${[header.join(','), ...lines].join('\r\n')}`;
}
