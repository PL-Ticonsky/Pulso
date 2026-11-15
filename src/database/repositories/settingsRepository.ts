import { getDatabase } from '@/database/database';
import { DEFAULT_SETTINGS } from '@/features/settings/defaults';
import type { AppSettings, LockscreenPrivacy, ThemePreference, WeekStart } from '@/types/models';

export async function getSetting(key: string): Promise<string | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM settings WHERE key = ?',
    [key],
  );
  return row?.value ?? null;
}

export async function setSetting(key: string, value: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    [key, value, new Date().toISOString()],
  );
}

export async function getAllSettings(): Promise<Record<string, string>> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{ key: string; value: string }>(
    'SELECT key, value FROM settings',
  );
  return Object.fromEntries(rows.map((row) => [row.key, row.value]));
}

export async function getAppSettings(): Promise<AppSettings> {
  const values = await getAllSettings();
  const positiveMinutes = (key: string, fallback: number): number => {
    const parsed = Number(values[key]);
    return Number.isFinite(parsed) && parsed >= 5 && parsed <= 24 * 60 ? parsed : fallback;
  };
  return {
    theme: (values.theme as ThemePreference | undefined) ?? 'dark',
    use24Hour: values.use_24_hour !== 'false',
    weekStart: (values.week_start as WeekStart | undefined) ?? 'monday',
    immersiveMode: values.immersive_mode !== 'false',
    liveTimerEnabled: values.live_timer_enabled !== 'false',
    lockscreenPrivacy: (['full', 'generic', 'hidden'].includes(values.lockscreen_privacy ?? '')
      ? values.lockscreen_privacy
      : DEFAULT_SETTINGS.lockscreenPrivacy) as LockscreenPrivacy,
    remindersEnabled: values.reminders_enabled !== 'false',
    reminderFirstMinutes: positiveMinutes(
      'reminder_first_minutes',
      DEFAULT_SETTINGS.reminderFirstMinutes,
    ),
    reminderRepeatMinutes:
      values.reminder_repeat_minutes === 'none'
        ? null
        : positiveMinutes('reminder_repeat_minutes', DEFAULT_SETTINGS.reminderRepeatMinutes ?? 30),
    reminderSound: values.reminder_sound !== 'false',
    reminderVibration: values.reminder_vibration !== 'false',
  };
}
