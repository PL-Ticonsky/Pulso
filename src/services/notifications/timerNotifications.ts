import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { getActiveSession } from '@/database/repositories/sessionRepository';
import { getAppSettings, getSetting, setSetting } from '@/database/repositories/settingsRepository';
import { sessionDurationSeconds } from '@/features/timer/engine';
import { categoryAccentOnBlack } from '@/theme/categoryColor';
import { formatDuration, formatLocalTime } from '@/utils/date';

export const TIMER_CHANNEL = 'pulso-timer';
export const TIMER_NOTIFICATION_ID = 'pulso-live-timer';
export const RUNNING_CATEGORY = 'pulso-running';
export const PAUSED_CATEGORY = 'pulso-paused';
export const ACTION_PAUSE = 'pause';
export const ACTION_RESUME = 'resume';
export const ACTION_FINISH = 'finish';
export const ACTION_OPEN = 'open';

let notificationQueue: Promise<void> = Promise.resolve();
let timerConfigurationReady = false;

Notifications.setNotificationHandler({
  handleNotification: async (notification) => {
    const reminder = notification.request.content.data?.kind === 'timer-reminder';
    return {
      shouldShowBanner: reminder,
      shouldShowList: true,
      shouldPlaySound: reminder,
      shouldSetBadge: false,
    };
  },
});

export async function configureTimerNotifications(requestPermission = true): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  if (!timerConfigurationReady) {
    await Notifications.setNotificationChannelAsync(TIMER_CHANNEL, {
      name: 'Temporizador en curso',
      description: 'Actividad en curso y controles de Pulso.',
      importance: Notifications.AndroidImportance.LOW,
      vibrationPattern: [0],
      enableVibrate: false,
      sound: null,
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
      showBadge: false,
    });
    const finishAction = {
      identifier: ACTION_FINISH,
      buttonTitle: 'Finalizar',
      options: { isDestructive: true, opensAppToForeground: false },
    };
    const openAction = {
      identifier: ACTION_OPEN,
      buttonTitle: 'Abrir Pulso',
      options: { opensAppToForeground: true },
    };
    await Notifications.setNotificationCategoryAsync(RUNNING_CATEGORY, [
      {
        identifier: ACTION_PAUSE,
        buttonTitle: 'Pausar',
        options: { opensAppToForeground: false },
      },
      finishAction,
      openAction,
    ]);
    await Notifications.setNotificationCategoryAsync(PAUSED_CATEGORY, [
      {
        identifier: ACTION_RESUME,
        buttonTitle: 'Reanudar',
        options: { opensAppToForeground: false },
      },
      finishAction,
      openAction,
    ]);
    timerConfigurationReady = true;
  }
  let permissions = await Notifications.getPermissionsAsync();
  if (requestPermission && permissions.status === 'undetermined') {
    permissions = await Notifications.requestPermissionsAsync();
  }
  return permissions.granted;
}

function enqueueNotificationOperation(operation: () => Promise<void>): Promise<void> {
  const result = notificationQueue.then(operation, operation);
  notificationQueue = result.catch(() => undefined);
  return result;
}

async function dismissCurrentTimerNotifications(): Promise<void> {
  const storedIdentifier = await getSetting('active_notification_id');
  const presented = await Notifications.getPresentedNotificationsAsync().catch(() => []);
  const identifiers = new Set(
    presented
      .filter(
        (item) =>
          item.request.content.data?.kind === 'live-timer' ||
          item.request.content.data?.url === '/timer',
      )
      .map((item) => item.request.identifier),
  );
  if (storedIdentifier) identifiers.add(storedIdentifier);
  identifiers.add(TIMER_NOTIFICATION_ID);
  await Promise.all(
    [...identifiers].map((item) =>
      Notifications.dismissNotificationAsync(item).catch(() => undefined),
    ),
  );
  await setSetting('active_notification_id', '');
}

async function dismissObsoleteTimerNotifications(): Promise<void> {
  const [storedIdentifier, presented] = await Promise.all([
    getSetting('active_notification_id'),
    Notifications.getPresentedNotificationsAsync().catch(() => []),
  ]);
  const obsolete = presented
    .filter(
      (item) =>
        item.request.identifier !== TIMER_NOTIFICATION_ID &&
        (item.request.content.data?.kind === 'live-timer' ||
          item.request.content.data?.url === '/timer'),
    )
    .map((item) => item.request.identifier);
  if (storedIdentifier && storedIdentifier !== TIMER_NOTIFICATION_ID)
    obsolete.push(storedIdentifier);
  await Promise.all(
    [...new Set(obsolete)].map((identifier) =>
      Notifications.dismissNotificationAsync(identifier).catch(() => undefined),
    ),
  );
}

export function dismissTimerNotification(): Promise<void> {
  return enqueueNotificationOperation(dismissCurrentTimerNotifications);
}

export function syncTimerNotification(): Promise<void> {
  if (Platform.OS !== 'android') return Promise.resolve();
  return enqueueNotificationOperation(async () => {
    const [active, settings] = await Promise.all([getActiveSession(), getAppSettings()]);
    if (!active || !settings.liveTimerEnabled) {
      await dismissCurrentTimerNotifications();
      return;
    }
    const granted = await configureTimerNotifications(false);
    if (!granted) return;
    await dismissObsoleteTimerNotifications();
    const paused = active.status === 'paused';
    const now = new Date();
    const durationSeconds = sessionDurationSeconds(active.segments, now);
    const identifier = await Notifications.scheduleNotificationAsync({
      identifier: TIMER_NOTIFICATION_ID,
      content: {
        title: active.activityName,
        body: `${active.categoryName} · ${paused ? 'En pausa' : 'En curso'} · ${paused ? formatDuration(durationSeconds) : `inició ${formatLocalTime(active.startedAtUtc)}`}`,
        data: {
          kind: 'live-timer',
          url: '/timer',
          sessionId: active.id,
          pulsoChronometer: true,
          pulsoChronometerRunning: !paused,
          pulsoChronometerWhen: now.getTime() - durationSeconds * 1000,
          pulsoFixedDuration: formatDuration(durationSeconds),
          pulsoPrivacy: settings.lockscreenPrivacy,
          pulsoRequestPromoted: !paused,
        },
        categoryIdentifier: paused ? PAUSED_CATEGORY : RUNNING_CATEGORY,
        sticky: true,
        autoDismiss: false,
        color: categoryAccentOnBlack(active.categoryColor),
        priority: Notifications.AndroidNotificationPriority.LOW,
      },
      trigger: { channelId: TIMER_CHANNEL },
    });
    await setSetting('active_notification_id', identifier);
  });
}
