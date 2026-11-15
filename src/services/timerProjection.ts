import { getAnalytics } from '@/database/repositories/analyticsRepository';
import { listGoals, getGoalProgress } from '@/database/repositories/goalRepository';
import { getActiveSession } from '@/database/repositories/sessionRepository';
import { getAppSettings } from '@/database/repositories/settingsRepository';
import { getPeriodRange } from '@/features/analytics/periods';
import { sessionDurationSeconds } from '@/features/timer/engine';
import { updateNativeWidget } from '@/services/native/pulsoNative';
import { reconcileTimerReminders } from '@/services/notifications/timerReminders';
import { syncTimerNotification } from '@/services/notifications/timerNotifications';
import { categoryAccentOnBlack } from '@/theme/categoryColor';
import { formatCompactDuration, localDayKey } from '@/utils/date';
import { enqueueTimerOperation } from '@/services/timerOperations';

export async function syncTimerWidget(): Promise<void> {
  const [active, today, goals, settings] = await Promise.all([
    getActiveSession(),
    getAnalytics(getPeriodRange('today')),
    listGoals(),
    getAppSettings(),
  ]);
  const now = new Date();
  if (active) {
    await updateNativeWidget({
      state: active.status === 'running' ? 'running' : 'paused',
      localDay: localDayKey(now),
      sessionId: active.id,
      activity: active.activityName,
      category: active.categoryName,
      color: categoryAccentOnBlack(active.categoryColor),
      durationSeconds: sessionDurationSeconds(active.segments, now),
      todaySeconds: today.totalSeconds,
    });
    return;
  }
  const daily = goals.filter((goal) => goal.periodType === 'daily');
  const progress = await Promise.all(
    daily.map(async (goal) => ({
      goal,
      progress: await getGoalProgress(goal, settings.weekStart, now),
    })),
  );
  progress.sort((left, right) => {
    if (left.progress.completed !== right.progress.completed)
      return left.progress.completed ? 1 : -1;
    return right.progress.percentage - left.progress.percentage;
  });
  const priority = progress[0];
  await updateNativeWidget({
    state: 'empty',
    localDay: localDayKey(now),
    color: priority ? categoryAccentOnBlack(priority.goal.categoryColor) : '#6366F1',
    todaySeconds: today.totalSeconds,
    goalLabel: priority
      ? `${priority.goal.activityName}: ${formatCompactDuration(priority.progress.elapsedSeconds)} / ${formatCompactDuration(priority.progress.targetSeconds)}`
      : 'Sin actividad en curso',
  });
}

export async function syncTimerProjectionsNow(): Promise<void> {
  await Promise.all([
    syncTimerNotification(),
    reconcileTimerReminders(),
    syncTimerWidget().catch(() => undefined),
  ]);
}

export function syncTimerProjections(): Promise<void> {
  return enqueueTimerOperation(syncTimerProjectionsNow);
}
