export const migration002 = `
CREATE TABLE IF NOT EXISTS activity_goals (
  id TEXT PRIMARY KEY NOT NULL,
  activity_id TEXT NOT NULL REFERENCES activities(id) ON UPDATE CASCADE ON DELETE CASCADE,
  period_type TEXT NOT NULL CHECK(period_type IN ('daily', 'weekly', 'monthly')),
  target_seconds INTEGER NOT NULL CHECK(target_seconds > 0),
  starts_on TEXT NOT NULL,
  ends_on TEXT,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK(is_active IN (0, 1)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK(ends_on IS NULL OR ends_on >= starts_on)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_one_active_goal_per_period
  ON activity_goals(activity_id, period_type) WHERE is_active = 1;
CREATE INDEX IF NOT EXISTS idx_goals_activity_history
  ON activity_goals(activity_id, period_type, starts_on DESC);

INSERT OR IGNORE INTO settings (key, value, updated_at)
VALUES ('immersive_mode', 'true', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'));
`;
