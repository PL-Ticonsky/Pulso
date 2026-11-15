import { beforeAll, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Platform } from 'react-native';

const mockNotifications = {
  __esModule: true,
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(async () => null),
  setNotificationCategoryAsync: jest.fn(async () => null),
  getPermissionsAsync: jest.fn(async () => ({ status: 'granted', granted: true })),
  requestPermissionsAsync: jest.fn(async () => ({ status: 'granted', granted: true })),
  scheduleNotificationAsync: jest.fn(async () => 'notification-id'),
  getPresentedNotificationsAsync: jest.fn(
    async (): Promise<
      { request: { identifier: string; content: { data: Record<string, unknown> } } }[]
    > => [],
  ),
  dismissNotificationAsync: jest.fn(async () => undefined),
  AndroidImportance: { LOW: 2 },
  AndroidNotificationVisibility: { PUBLIC: 1 },
  AndroidNotificationPriority: { LOW: 'low' },
};
let mockActiveNotificationId: string | null = null;
let mockActiveSession: Record<string, unknown> | null;
let mockSettings: Record<string, unknown>;

jest.mock('expo-notifications', () => mockNotifications);
jest.mock('@/database/repositories/sessionRepository', () => ({
  getActiveSession: jest.fn(async () => mockActiveSession),
}));
jest.mock('@/database/repositories/settingsRepository', () => ({
  getAppSettings: jest.fn(async () => mockSettings),
  getSetting: jest.fn(async (key: string) =>
    key === 'active_notification_id' ? mockActiveNotificationId : null,
  ),
  setSetting: jest.fn(async (key: string, value: string) => {
    if (key === 'active_notification_id') mockActiveNotificationId = value;
  }),
}));

let timerNotifications: typeof import('@/services/notifications/timerNotifications');

describe('notificación del temporizador', () => {
  beforeAll(() => {
    timerNotifications = require('@/services/notifications/timerNotifications');
  });

  beforeEach(() => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'android' });
    mockActiveNotificationId = null;
    mockSettings = { liveTimerEnabled: true, lockscreenPrivacy: 'full' };
    mockActiveSession = {
      id: 'session-id',
      activityName: 'Desarrollo',
      categoryName: 'Trabajo',
      categoryColor: '#14B8A6',
      startedAtUtc: '2026-07-27T15:00:00.000Z',
      updatedAt: '2026-07-27T15:00:00.000Z',
      status: 'running',
      segments: [
        {
          startedAtUtc: '2026-07-27T15:00:00.000Z',
          endedAtUtc: null,
        },
      ],
    };
    jest.clearAllMocks();
  });

  it('publica en el canal propio y deja las acciones en segundo plano', async () => {
    const { ACTION_FINISH, ACTION_PAUSE, RUNNING_CATEGORY, TIMER_CHANNEL } = timerNotifications;
    await timerNotifications.syncTimerNotification();

    expect(mockNotifications.setNotificationChannelAsync).toHaveBeenCalledWith(
      TIMER_CHANNEL,
      expect.objectContaining({ name: 'Temporizador en curso' }),
    );
    expect(mockNotifications.setNotificationCategoryAsync).toHaveBeenCalledWith(
      RUNNING_CATEGORY,
      expect.arrayContaining([
        expect.objectContaining({
          identifier: ACTION_PAUSE,
          options: expect.objectContaining({ opensAppToForeground: false }),
        }),
        expect.objectContaining({
          identifier: ACTION_FINISH,
          options: expect.objectContaining({ opensAppToForeground: false }),
        }),
      ]),
    );
    expect(mockNotifications.scheduleNotificationAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        identifier: timerNotifications.TIMER_NOTIFICATION_ID,
        trigger: { channelId: TIMER_CHANNEL },
        content: expect.objectContaining({
          title: 'Desarrollo',
          data: expect.objectContaining({
            kind: 'live-timer',
            pulsoChronometer: true,
            pulsoChronometerRunning: true,
            pulsoRequestPromoted: true,
          }),
        }),
      }),
    );
  });

  it('serializa sincronizaciones y retira notificaciones huérfanas', async () => {
    mockNotifications.getPresentedNotificationsAsync.mockResolvedValueOnce([
      {
        request: {
          identifier: 'orphan-id',
          content: { data: { url: '/timer' } },
        },
      },
    ]);

    await Promise.all([
      timerNotifications.syncTimerNotification(),
      timerNotifications.syncTimerNotification(),
    ]);

    expect(mockNotifications.dismissNotificationAsync).toHaveBeenCalledWith('orphan-id');
    expect(mockNotifications.dismissNotificationAsync).toHaveBeenCalledWith('notification-id');
    expect(mockNotifications.scheduleNotificationAsync).toHaveBeenCalledTimes(2);
  });

  it('congela el cronómetro al pausar y transporta la privacidad', async () => {
    mockSettings = { liveTimerEnabled: true, lockscreenPrivacy: 'generic' };
    mockActiveSession = {
      ...mockActiveSession,
      status: 'paused',
      segments: [
        {
          startedAtUtc: '2026-07-27T15:00:00.000Z',
          endedAtUtc: '2026-07-27T15:30:00.000Z',
        },
      ],
    };
    await timerNotifications.syncTimerNotification();
    expect(mockNotifications.scheduleNotificationAsync).toHaveBeenLastCalledWith(
      expect.objectContaining({
        content: expect.objectContaining({
          categoryIdentifier: timerNotifications.PAUSED_CATEGORY,
          data: expect.objectContaining({
            pulsoChronometerRunning: false,
            pulsoFixedDuration: '00:30:00',
            pulsoPrivacy: 'generic',
            pulsoRequestPromoted: false,
          }),
        }),
      }),
    );
  });

  it('finalización o desactivación retira la única notificación estable', async () => {
    mockActiveSession = null;
    await timerNotifications.syncTimerNotification();
    expect(mockNotifications.dismissNotificationAsync).toHaveBeenCalledWith(
      timerNotifications.TIMER_NOTIFICATION_ID,
    );
    expect(mockNotifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  });
});
