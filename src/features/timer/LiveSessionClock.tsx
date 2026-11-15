import { useSyncExternalStore } from 'react';

import { AppText } from '@/components/AppText';
import { sessionDurationSeconds } from '@/features/timer/engine';
import type { SessionDetails } from '@/types/models';
import { formatDuration } from '@/utils/date';

let sample = new Date();
let interval: ReturnType<typeof setInterval> | undefined;
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  sample = new Date();
  if (!interval) {
    interval = setInterval(() => {
      sample = new Date();
      listeners.forEach((item) => item());
    }, 1000);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && interval) {
      clearInterval(interval);
      interval = undefined;
    }
  };
}

function snapshot(): number {
  return sample.getTime();
}

export function useClockNow(): Date {
  return new Date(useSyncExternalStore(subscribe, snapshot, snapshot));
}

export function liveSessionSeconds(session: SessionDetails, now = new Date()): number {
  return sessionDurationSeconds(session.segments, now);
}

export function useLiveSessionSeconds(session: SessionDetails): number {
  const current = useClockNow();
  const now = session.status === 'running' ? current : new Date(session.updatedAt);
  return liveSessionSeconds(session, now);
}

export function LiveSessionClock({
  session,
  style,
}: {
  session: SessionDetails;
  style?: React.ComponentProps<typeof AppText>['style'];
}) {
  const seconds = useLiveSessionSeconds(session);
  return (
    <AppText
      variant="timer"
      style={style}
      accessibilityLabel={`Duración ${formatDuration(seconds)}`}
    >
      {formatDuration(seconds)}
    </AppText>
  );
}
