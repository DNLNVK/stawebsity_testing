CREATE TABLE IF NOT EXISTS academy_progress (
  slot INTEGER PRIMARY KEY CHECK (slot = 1),
  revision INTEGER NOT NULL,
  profile TEXT NOT NULL
);
INSERT OR IGNORE INTO academy_progress (slot, revision, profile)
VALUES (1, 0, 'null');
