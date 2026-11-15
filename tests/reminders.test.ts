import { beforeAll, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Platform } from 'react-native';

const mockNotifications = {
  __esModule: true,
  setNotificationChannelAsync: jest.fn(async () => null),
  setNotificationCategoryAsync: jest.fn(async () => null),
  getPermissionsAsync: jest.fn(async () => ({ granted: true })),
  scheduleNotificationAsync: jest.fn(async () => 'scheduled'),
  getAllScheduledNotificationsAsync: jest.fn(
    async (): Promise<
      Array<{ identifier: string; content: { data?: Record<string, unknown> } }>
    > => [],
  ),
  getPresentedNotificationsAsync: jest.fn(async () => []),
  cancelScheduledNotificationAsync: jest.fn(async () => undefined),
  dismissNotificationAsync: jest.fn(async () => undefined),
  AndroidImportance: { DEFAULT: 3 },
  AndroidNotificationVisibility: { PRIVATE: 0 },
  AndroidNotificationPriority: { DEFAULT: 'default' },
  SchedulableTriggerInputTypes: { TIME_INTERVAL: 'timeInterval' },
};

let mockActive: Record<string, unknown> | null;
let mockSettings: Record<string, unknown>;
let mockStoredReminderId = '';

jest.mock('expo-notifications', () => mockNotifications);
jest.mock('@/database/repositories/sessionRepository', () => ({
  getActiveSession: jest.fn(async () => mockActive),
}));
jest.mock('@/database/repositories/settingsRepository', () => ({
  getAppSettings: jest.fn(async () => mockSettings),
  getSetting: jest.fn(async () => mockStoredReminderId),
  setSetting: jest.fn(async (key: string, value: string) => {
    if (key === 'active_reminder_id') mockStoredReminderId = value;
  }),
}));

let reminders: typeof import('@/services/notifications/timerReminders');

describe('recordatorios del temporizador', () => {
  beforeAll(() => {
    reminders = require('@/services/notifications/timerReminders');
  });
  beforeEach(() => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'android' });
    jest.clearAllMocks();
    mockActive = {
      id: 'session-1',
      activityName: 'Movilidad',
      categoryColor: '#14B8A6',
      status: 'running',
      segments: [
        { startedAtUtc: new Date(Date.now() - 10 * 60_000).toISOString(), endedAtUtc: null },
      ],
    };
    mockSettings = {
      remindersEnabled: true,
      reminderFirstMinutes: 60,
      reminderRepeatMinutes: 30,
      reminderSound: true,
      reminderVibration: true,
    };
    mockStoredReminderId = '';
    mockNotifications.getPermissionsAsync.mockResolvedValue({ granted: true });
  });

  it('programa exactamente el primer aviso con ID determinístico', async () => {
    await reminders.reconcileTimerReminders();
    expect(mockNotifications.scheduleNotificationAsync).toHaveBeenCalledTimes(1);
    expect(mockNotifications.scheduleNotificationAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        identifier: reminders.reminderIdentifier('session-1'),
        trigger: expect.objectContaining({ type: 'timeInterval', repeats: false }),
      }),
    );
  });

  it('pausa y permiso denegado cancelan sin volver a programar', async () => {
    mockActive = { ...mockActive, status: 'paused' };
    await reminders.reconcileTimerReminders();
    expect(mockNotifications.scheduleNotificationAsync).not.toHaveBeenCalled();

    mockActive = { ...mockActive, status: 'running' };
    mockNotifications.getPermissionsAsync.mockResolvedValue({ granted: false });
    await reminders.reconcileTimerReminders();
    expect(mockNotifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('reanuda desde duración real y salta avisos vencidos sin tormenta', () => {
    expect(reminders.nextReminderDelaySeconds(4_000, 60, 30)).toBe(1_400);
    expect(reminders.nextReminderDelaySeconds(26 * 3_600, 60, 30)).toBe(1_800);
    expect(reminders.nextReminderDelaySeconds(3_601, 60, null)).toBeNull();
  });

  it('valida personalizados entre 5 minutos y 24 horas', () => {
    expect(reminders.validateReminderMinutes(5)).toBe(5);
    expect(reminders.validateReminderMinutes(1_440)).toBe(1_440);
    for (const invalid of [0, -1, Number.NaN, Number.POSITIVE_INFINITY, 1_441]) {
      expect(() => reminders.validateReminderMinutes(invalid)).toThrow('5 minutos');
    }
  });

  it('cancela recordatorios legados por prefijo aunque falten datos', async () => {
    mockNotifications.getAllScheduledNotificationsAsync.mockResolvedValueOnce([
      { identifier: 'pulso-reminder-legacy', content: {} },
    ]);
    await reminders.cancelTimerReminders();
    expect(mockNotifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith(
      'pulso-reminder-legacy',
    );
  });
});
