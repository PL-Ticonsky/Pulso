import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { getActiveSession } from '@/database/repositories/sessionRepository';
import { getAppSettings, getSetting, setSetting } from '@/database/repositories/settingsRepository';
import { sessionDurationSeconds } from '@/features/timer/engine';
import { formatCompactDuration } from '@/utils/date';
import { AppError } from '@/utils/errors';

export const REMINDER_CHANNEL = 'pulso-reminders';
export const REMINDER_CATEGORY = 'pulso-reminder-actions';
export const ACTION_CONTINUE = 'continue';
let reminderChannelSignature = '';

export function reminderIdentifier(sessionId: string): string {
  return `pulso-reminder-${sessionId}`;
}

export function validateReminderMinutes(value: number): number {
  if (!Number.isFinite(value) || value < 5 || value > 24 * 60)
    throw new AppError(
      'El intervalo debe estar entre 5 minutos y 24 horas.',
      'INVALID_REMINDER_INTERVAL',
    );
  return Math.round(value);
}

export function nextReminderDelaySeconds(
  elapsedSeconds: number,
  firstMinutes: number,
  repeatMinutes: number | null,
): number | null {
  const first = validateReminderMinutes(firstMinutes) * 60;
  const elapsed = Math.max(0, Math.floor(elapsedSeconds));
  if (elapsed < first) return first - elapsed;
  if (repeatMinutes === null) return null;
  const repeat = validateReminderMinutes(repeatMinutes) * 60;
  const nextThreshold = first + (Math.floor((elapsed - first) / repeat) + 1) * repeat;
  return Math.max(1, nextThreshold - elapsed);
}

async function configureReminderChannel(): Promise<void> {
  const settings = await getAppSettings();
  const signature = `${settings.reminderSound}:${settings.reminderVibration}`;
  if (signature === reminderChannelSignature) return;
  await Notifications.setNotificationChannelAsync(REMINDER_CHANNEL, {
    name: 'Recordatorios del temporizador',
    description: 'Avisos locales para revisar sesiones prolongadas.',
    importance: Notifications.AndroidImportance.DEFAULT,
    enableVibrate: settings.reminderVibration,
    vibrationPattern: settings.reminderVibration ? [0, 250, 150, 250] : [0],
    ...(settings.reminderSound ? {} : { sound: null }),
    showBadge: false,
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PRIVATE,
  });
  await Notifications.setNotificationCategoryAsync(REMINDER_CATEGORY, [
    {
      identifier: ACTION_CONTINUE,
      buttonTitle: 'Continuar',
      options: { opensAppToForeground: false },
    },
    {
      identifier: 'pause',
      buttonTitle: 'Pausar',
      options: { opensAppToForeground: false },
    },
    {
      identifier: 'finish',
      buttonTitle: 'Finalizar',
      options: { isDestructive: true, opensAppToForeground: false },
    },
    {
      identifier: 'open',
      buttonTitle: 'Abrir Pulso',
      options: { opensAppToForeground: true },
    },
  ]);
  reminderChannelSignature = signature;
}

export async function cancelTimerReminders(sessionId?: string): Promise<void> {
  const [scheduled, presented, storedIdentifier] = await Promise.all([
    Notifications.getAllScheduledNotificationsAsync().catch(() => []),
    Notifications.getPresentedNotificationsAsync().catch(() => []),
    getSetting('active_reminder_id'),
  ]);
  const identifiers = scheduled
    .filter(
      (item) =>
        (item.identifier.startsWith('pulso-reminder-') ||
          item.content.data?.kind === 'timer-reminder') &&
        (!sessionId || item.content.data?.sessionId === sessionId),
    )
    .map((item) => item.identifier);
  if (storedIdentifier) identifiers.push(storedIdentifier);
  if (sessionId) identifiers.push(reminderIdentifier(sessionId));
  await Promise.all(
    [...new Set(identifiers)].map((id) =>
      Notifications.cancelScheduledNotificationAsync(id).catch(() => undefined),
    ),
  );
  await Promise.all(
    presented
      .filter(
        (item) =>
          item.request.content.data?.kind === 'timer-reminder' &&
          (!sessionId || item.request.content.data?.sessionId === sessionId),
      )
      .map((item) =>
        Notifications.dismissNotificationAsync(item.request.identifier).catch(() => undefined),
      ),
  );
  await setSetting('active_reminder_id', '');
}

export async function reconcileTimerReminders(): Promise<void> {
  if (Platform.OS !== 'android') return;
  const [active, settings, permissions] = await Promise.all([
    getActiveSession(),
    getAppSettings(),
    Notifications.getPermissionsAsync(),
  ]);
  await cancelTimerReminders(active?.id);
  if (!active || active.status !== 'running' || !settings.remindersEnabled || !permissions.granted)
    return;
  const elapsed = sessionDurationSeconds(active.segments, new Date());
  const delay = nextReminderDelaySeconds(
    elapsed,
    settings.reminderFirstMinutes,
    settings.reminderRepeatMinutes,
  );
  if (delay === null) return;
  await configureReminderChannel();
  const identifier = await Notifications.scheduleNotificationAsync({
    identifier: reminderIdentifier(active.id),
    content: {
      title: `¿Sigues con ${active.activityName}?`,
      body: `Llevas ${formatCompactDuration(elapsed + delay)} registrando tiempo. Pausa o finaliza si ya terminaste.`,
      data: { kind: 'timer-reminder', url: '/timer', sessionId: active.id },
      categoryIdentifier: REMINDER_CATEGORY,
      sound: settings.reminderSound ? 'default' : false,
      autoDismiss: true,
      color: active.categoryColor,
      priority: Notifications.AndroidNotificationPriority.DEFAULT,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: delay,
      repeats: false,
      channelId: REMINDER_CHANNEL,
    },
  });
  await setSetting('active_reminder_id', identifier);
}
