import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';

import {
  finishSession,
  getActiveSession,
  pauseSession,
  resumeSession,
} from '@/database/repositories/sessionRepository';
import {
  ACTION_FINISH,
  ACTION_PAUSE,
  ACTION_RESUME,
} from '@/services/notifications/timerNotifications';
import { ACTION_CONTINUE } from '@/services/notifications/timerReminders';
import { enqueueTimerOperation } from '@/services/timerOperations';
import { syncTimerProjectionsNow } from '@/services/timerProjection';

export const NOTIFICATION_ACTION_TASK = 'pulso-notification-action';

if (!TaskManager.isTaskDefined(NOTIFICATION_ACTION_TASK)) {
  TaskManager.defineTask<Notifications.NotificationTaskPayload>(
    NOTIFICATION_ACTION_TASK,
    async ({ data, error }) => {
      if (error || !('actionIdentifier' in data)) return;
      await enqueueTimerOperation(async () => {
        const active = await getActiveSession();
        if (!active) return;
        if (data.actionIdentifier === ACTION_PAUSE) await pauseSession(active.id);
        if (data.actionIdentifier === ACTION_RESUME) await resumeSession(active.id);
        if (data.actionIdentifier === ACTION_FINISH) {
          try {
            await finishSession(active.id);
          } catch {
            // A repeated finish action is intentionally idempotent.
          }
        }
        if (
          data.actionIdentifier === ACTION_PAUSE ||
          data.actionIdentifier === ACTION_RESUME ||
          data.actionIdentifier === ACTION_FINISH ||
          data.actionIdentifier === ACTION_CONTINUE
        ) {
          await syncTimerProjectionsNow();
        }
      });
    },
  );
}

export async function registerNotificationActionTask(): Promise<void> {
  const registered = await TaskManager.isTaskRegisteredAsync(NOTIFICATION_ACTION_TASK);
  if (!registered) await Notifications.registerTaskAsync(NOTIFICATION_ACTION_TASK);
}
