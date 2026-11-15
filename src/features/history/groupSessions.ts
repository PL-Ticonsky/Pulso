import type { SessionDetails } from '@/types/models';
import { localDayKey } from '@/utils/date';

export function groupSessionsByLocalDay(sessions: SessionDetails[]): [string, SessionDetails[]][] {
  const groups = new Map<string, SessionDetails[]>();
  for (const session of sessions) {
    const key = localDayKey(new Date(session.startedAtUtc));
    groups.set(key, [...(groups.get(key) ?? []), session]);
  }
  return [...groups.entries()];
}
