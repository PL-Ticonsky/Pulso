export type SessionStatus = 'running' | 'paused' | 'completed';
export type EntryType = 'timer' | 'manual';
export type ThemePreference = 'light' | 'dark' | 'system';
export type WeekStart = 'monday' | 'sunday';
export type GoalPeriod = 'daily' | 'weekly' | 'monthly';
export type LockscreenPrivacy = 'full' | 'generic' | 'hidden';

export interface Category {
  id: string;
  name: string;
  color: string;
  icon: string;
  sortOrder: number;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Activity {
  id: string;
  categoryId: string;
  name: string;
  description: string | null;
  sortOrder: number;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ActivityGoal {
  id: string;
  activityId: string;
  periodType: GoalPeriod;
  targetSeconds: number;
  startsOn: string;
  endsOn: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ActivityGoalDetails extends ActivityGoal {
  activityName: string;
  categoryName: string;
  categoryColor: string;
}

export interface Session {
  id: string;
  activityId: string;
  startedAtUtc: string;
  endedAtUtc: string | null;
  status: SessionStatus;
  notes: string | null;
  entryType: EntryType;
  createdAt: string;
  updatedAt: string;
}

export interface SessionSegment {
  id: string;
  sessionId: string;
  startedAtUtc: string;
  endedAtUtc: string | null;
  timeZone: string;
  createdAt: string;
  updatedAt: string;
}

export interface SessionDetails extends Session {
  activityName: string;
  categoryId: string;
  categoryName: string;
  categoryColor: string;
  segments: SessionSegment[];
}

export interface AppSettings {
  theme: ThemePreference;
  use24Hour: boolean;
  weekStart: WeekStart;
  immersiveMode: boolean;
  liveTimerEnabled: boolean;
  lockscreenPrivacy: LockscreenPrivacy;
  remindersEnabled: boolean;
  reminderFirstMinutes: number;
  reminderRepeatMinutes: number | null;
  reminderSound: boolean;
  reminderVibration: boolean;
}

export interface DateRange {
  startUtc: string;
  endUtc: string;
}

export interface BackupPayloadV1 {
  formatVersion: 1;
  createdAtUtc: string;
  appVersion: string;
  categories: Category[];
  activities: Activity[];
  sessions: Session[];
  segments: SessionSegment[];
  settings: Record<string, string>;
}

export interface BackupPayload {
  formatVersion: 2;
  createdAtUtc: string;
  appVersion: string;
  categories: Category[];
  activities: Activity[];
  goals: ActivityGoal[];
  sessions: Session[];
  segments: SessionSegment[];
  settings: Record<string, string>;
}
