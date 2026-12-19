-- Chat pembeli ↔ penjual di dalam situs, hanya untuk paket yang mengizinkan (awalnya Paket Potret).
ALTER TABLE packages ADD COLUMN allows_chat INTEGER NOT NULL DEFAULT 0;
UPDATE packages SET allows_chat = 1 WHERE code = 'potret';

CREATE TABLE chat_messages (
  id              TEXT PRIMARY KEY,
  event_id        TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  sender          TEXT NOT NULL CHECK (sender IN ('client', 'admin')),
  body            TEXT NOT NULL CHECK (length(body) BETWEEN 1 AND 2000),
  created_at      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  read_by_admin   INTEGER NOT NULL DEFAULT 0,
  read_by_client  INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX idx_chat_event_time ON chat_messages(event_id, created_at);
CREATE INDEX idx_chat_unread_admin ON chat_messages(read_by_admin, sender);
