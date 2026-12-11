-- Konten tambahan halaman tamu (profil, akad, live streaming, cerita, amplop) disimpan sebagai JSON,
-- musik latar per acara, dan ucapan tamu.
ALTER TABLE events ADD COLUMN extras TEXT NOT NULL DEFAULT '{}';
ALTER TABLE events ADD COLUMN music_mode TEXT NOT NULL DEFAULT 'default' CHECK (music_mode IN ('default', 'none', 'custom'));
ALTER TABLE events ADD COLUMN music_path TEXT;
ALTER TABLE events ADD COLUMN music_version INTEGER NOT NULL DEFAULT 0;

CREATE TABLE wishes (
  id             TEXT PRIMARY KEY,
  event_id       TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  invitation_id  TEXT REFERENCES invitations(id) ON DELETE SET NULL,
  name           TEXT NOT NULL,
  message        TEXT NOT NULL,
  hidden         INTEGER NOT NULL DEFAULT 0,
  created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX idx_wishes_event ON wishes(event_id, created_at);
