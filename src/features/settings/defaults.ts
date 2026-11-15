import type { AppSettings } from '@/types/models';

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  use24Hour: true,
  weekStart: 'monday',
  immersiveMode: true,
  liveTimerEnabled: true,
  lockscreenPrivacy: 'full',
  remindersEnabled: true,
  reminderFirstMinutes: 60,
  reminderRepeatMinutes: 30,
  reminderSound: true,
  reminderVibration: true,
};
