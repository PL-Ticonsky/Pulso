import {
  finishSession,
  getActiveSession,
  pauseSession,
  resumeSession,
} from '@/database/repositories/sessionRepository';
import { enqueueTimerOperation } from '@/services/timerOperations';
import { syncTimerProjectionsNow } from '@/services/timerProjection';
import { useAppStore } from '@/store/appStore';

async function runDeepLink(url: string): Promise<void> {
  const parsed = new URL(url);
  if (parsed.searchParams.get('source') !== 'widget') return;
  const action = parsed.searchParams.get('action');
  if (!['pause', 'resume', 'finish'].includes(action ?? '')) return;
  const active = await getActiveSession();
  const sessionId = parsed.searchParams.get('sessionId');
  if (!active || active.id !== sessionId) return;
  try {
    if (action === 'pause' && active.status === 'running') await pauseSession(active.id);
    if (action === 'resume' && active.status === 'paused') await resumeSession(active.id);
    if (action === 'finish') await finishSession(active.id);
  } catch {
    // Deep links can be delivered twice by a launcher; repository state wins.
  }
  await useAppStore.getState().refreshActive();
  await syncTimerProjectionsNow();
}

export function handleTimerDeepLink(url: string): Promise<void> {
  return enqueueTimerOperation(() => runDeepLink(url));
}
