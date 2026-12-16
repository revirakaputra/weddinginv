ALTER TABLE designs ADD COLUMN style TEXT;
ALTER TABLE checkouts ADD COLUMN design_style TEXT;
ALTER TABLE events ADD COLUMN design_style TEXT;

CREATE TABLE design_candidates (
  id TEXT PRIMARY KEY,
  parent_id TEXT UNIQUE REFERENCES design_candidates(id),
  revision INTEGER NOT NULL CHECK (revision BETWEEN 1 AND 4),
  scheduled_day TEXT UNIQUE,
  name TEXT NOT NULL,
  style TEXT NOT NULL,
  source TEXT NOT NULL CHECK (source IN ('studio', 'openai')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  feedback TEXT NOT NULL DEFAULT '',
  design_slug TEXT UNIQUE REFERENCES designs(slug),
  reviewed_by TEXT REFERENCES users(id),
  reviewed_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX design_candidates_status ON design_candidates(status, created_at);
