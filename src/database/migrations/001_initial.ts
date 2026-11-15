export const migration001 = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL COLLATE NOCASE CHECK(length(trim(name)) > 0),
  color TEXT NOT NULL,
  icon TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_archived INTEGER NOT NULL DEFAULT 0 CHECK(is_archived IN (0, 1)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS activities (
  id TEXT PRIMARY KEY NOT NULL,
  category_id TEXT NOT NULL REFERENCES categories(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  name TEXT NOT NULL COLLATE NOCASE CHECK(length(trim(name)) > 0),
  description TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_archived INTEGER NOT NULL DEFAULT 0 CHECK(is_archived IN (0, 1)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY NOT NULL,
  activity_id TEXT NOT NULL REFERENCES activities(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  started_at_utc TEXT NOT NULL,
  ended_at_utc TEXT,
  status TEXT NOT NULL CHECK(status IN ('running', 'paused', 'completed')),
  notes TEXT,
  entry_type TEXT NOT NULL CHECK(entry_type IN ('timer', 'manual')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK((status = 'completed' AND ended_at_utc IS NOT NULL) OR (status != 'completed' AND ended_at_utc IS NULL)),
  CHECK(ended_at_utc IS NULL OR ended_at_utc > started_at_utc)
);

CREATE TABLE IF NOT EXISTS session_segments (
  id TEXT PRIMARY KEY NOT NULL,
  session_id TEXT NOT NULL REFERENCES sessions(id) ON UPDATE CASCADE ON DELETE CASCADE,
  started_at_utc TEXT NOT NULL,
  ended_at_utc TEXT,
  time_zone TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK(ended_at_utc IS NULL OR ended_at_utc > started_at_utc)
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_one_active_session
  ON sessions((1)) WHERE status IN ('running', 'paused');
CREATE UNIQUE INDEX IF NOT EXISTS idx_one_open_segment_per_session
  ON session_segments(session_id) WHERE ended_at_utc IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_categories_active_name
  ON categories(name) WHERE is_archived = 0;
CREATE UNIQUE INDEX IF NOT EXISTS idx_activities_active_name
  ON activities(category_id, name) WHERE is_archived = 0;
CREATE INDEX IF NOT EXISTS idx_activities_category ON activities(category_id, is_archived, sort_order);
CREATE INDEX IF NOT EXISTS idx_sessions_activity ON sessions(activity_id);
CREATE INDEX IF NOT EXISTS idx_sessions_started ON sessions(started_at_utc DESC);
CREATE INDEX IF NOT EXISTS idx_segments_session ON session_segments(session_id, started_at_utc);
CREATE INDEX IF NOT EXISTS idx_segments_range ON session_segments(started_at_utc, ended_at_utc);
`;
