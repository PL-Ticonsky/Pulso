export const migration003 = `
INSERT OR IGNORE INTO settings (key, value, updated_at) VALUES
  ('live_timer_enabled', 'true', strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ('lockscreen_privacy', 'full', strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ('reminders_enabled', 'true', strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ('reminder_first_minutes', '60', strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ('reminder_repeat_minutes', '30', strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ('reminder_sound', 'true', strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ('reminder_vibration', 'true', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'));
`;
