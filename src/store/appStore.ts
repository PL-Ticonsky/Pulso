import { create } from 'zustand';

import { listActivities, listCategories } from '@/database/repositories/catalogRepository';
import { getActiveSession } from '@/database/repositories/sessionRepository';
import { getAppSettings, setSetting } from '@/database/repositories/settingsRepository';
import { DEFAULT_SETTINGS } from '@/features/settings/defaults';
import type {
  Activity,
  AppSettings,
  Category,
  SessionDetails,
  ThemePreference,
  WeekStart,
  LockscreenPrivacy,
} from '@/types/models';
import { toUserMessage } from '@/utils/errors';

interface AppState {
  ready: boolean;
  busy: boolean;
  error: string | null;
  categories: Category[];
  activities: Activity[];
  activeSession: SessionDetails | null;
  settings: AppSettings;
  initialize: () => Promise<void>;
  refreshCatalog: (includeArchived?: boolean) => Promise<void>;
  refreshActive: () => Promise<void>;
  setTheme: (value: ThemePreference) => Promise<void>;
  setUse24Hour: (value: boolean) => Promise<void>;
  setWeekStart: (value: WeekStart) => Promise<void>;
  setImmersiveMode: (value: boolean) => Promise<void>;
  setLiveTimerEnabled: (value: boolean) => Promise<void>;
  setLockscreenPrivacy: (value: LockscreenPrivacy) => Promise<void>;
  setRemindersEnabled: (value: boolean) => Promise<void>;
  setReminderFirstMinutes: (value: number) => Promise<void>;
  setReminderRepeatMinutes: (value: number | null) => Promise<void>;
  setReminderSound: (value: boolean) => Promise<void>;
  setReminderVibration: (value: boolean) => Promise<void>;
  setError: (message: string | null) => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  ready: false,
  busy: false,
  error: null,
  categories: [],
  activities: [],
  activeSession: null,
  settings: DEFAULT_SETTINGS,
  initialize: async () => {
    set({ busy: true, error: null });
    try {
      const [categories, activities, activeSession, settings] = await Promise.all([
        listCategories(),
        listActivities(),
        getActiveSession(),
        getAppSettings(),
      ]);
      set({ categories, activities, activeSession, settings, ready: true });
    } catch (error) {
      set({ error: toUserMessage(error) });
    } finally {
      set({ busy: false });
    }
  },
  refreshCatalog: async (includeArchived = false) => {
    const [categories, activities] = await Promise.all([
      listCategories(includeArchived),
      listActivities(undefined, includeArchived),
    ]);
    set({ categories, activities });
  },
  refreshActive: async () => set({ activeSession: await getActiveSession() }),
  setTheme: async (value) => {
    await setSetting('theme', value);
    set({ settings: { ...get().settings, theme: value } });
  },
  setUse24Hour: async (value) => {
    await setSetting('use_24_hour', String(value));
    set({ settings: { ...get().settings, use24Hour: value } });
  },
  setWeekStart: async (value) => {
    await setSetting('week_start', value);
    set({ settings: { ...get().settings, weekStart: value } });
  },
  setImmersiveMode: async (value) => {
    await setSetting('immersive_mode', String(value));
    set({ settings: { ...get().settings, immersiveMode: value } });
  },
  setLiveTimerEnabled: async (value) => {
    await setSetting('live_timer_enabled', String(value));
    set({ settings: { ...get().settings, liveTimerEnabled: value } });
  },
  setLockscreenPrivacy: async (value) => {
    await setSetting('lockscreen_privacy', value);
    set({ settings: { ...get().settings, lockscreenPrivacy: value } });
  },
  setRemindersEnabled: async (value) => {
    await setSetting('reminders_enabled', String(value));
    set({ settings: { ...get().settings, remindersEnabled: value } });
  },
  setReminderFirstMinutes: async (value) => {
    await setSetting('reminder_first_minutes', String(value));
    set({ settings: { ...get().settings, reminderFirstMinutes: value } });
  },
  setReminderRepeatMinutes: async (value) => {
    await setSetting('reminder_repeat_minutes', value === null ? 'none' : String(value));
    set({ settings: { ...get().settings, reminderRepeatMinutes: value } });
  },
  setReminderSound: async (value) => {
    await setSetting('reminder_sound', String(value));
    set({ settings: { ...get().settings, reminderSound: value } });
  },
  setReminderVibration: async (value) => {
    await setSetting('reminder_vibration', String(value));
    set({ settings: { ...get().settings, reminderVibration: value } });
  },
  setError: (error) => set({ error }),
}));
