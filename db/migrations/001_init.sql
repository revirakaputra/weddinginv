-- Skema awal aplikasi undangan digital.
-- Semua waktu disimpan sebagai teks ISO-8601 UTC kecuali disebut lain.

CREATE TABLE users (
  id            TEXT PRIMARY KEY,
  email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name          TEXT NOT NULL,
  role          TEXT NOT NULL CHECK (role IN ('admin', 'client')),
  password_hash TEXT,
  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

-- Sesi login dashboard (hanya hash token yang disimpan)
CREATE TABLE auth_sessions (
  id          TEXT PRIMARY KEY,
  token_hash  TEXT NOT NULL UNIQUE,
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at  TEXT NOT NULL,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

-- Link akses sekali pakai untuk client (pengganti email pada versi lokal)
CREATE TABLE access_links (
  id          TEXT PRIMARY KEY,
  token_hash  TEXT NOT NULL UNIQUE,
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at  TEXT NOT NULL,
  used_at     TEXT,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

-- Konfigurasi paket (harga dapat diubah dari dashboard penjual)
CREATE TABLE packages (
  code           TEXT PRIMARY KEY CHECK (code IN ('klasik', 'potret')),
  name           TEXT NOT NULL,
  description    TEXT NOT NULL,
  price_idr      INTEGER NOT NULL CHECK (price_idr >= 0),
  allows_photo   INTEGER NOT NULL CHECK (allows_photo IN (0, 1)),
  default_quota  INTEGER NOT NULL CHECK (default_quota > 0),
  default_active_days_after_event INTEGER NOT NULL DEFAULT 30
);

INSERT INTO packages (code, name, description, price_idr, allows_photo, default_quota) VALUES
  ('klasik', 'Paket Klasik', 'Undangan berbasis tulisan dengan bingkai dan ornamen floral.', 29000, 0, 10),
  ('potret', 'Paket Potret', 'Semua fungsi Klasik ditambah satu foto sampul pasangan.', 49000, 1, 10);

-- Satu acara = satu pesanan
CREATE TABLE events (
  id               TEXT PRIMARY KEY,
  owner_user_id    TEXT NOT NULL REFERENCES users(id),
  package_code     TEXT NOT NULL REFERENCES packages(code),
  price_idr        INTEGER NOT NULL,
  payment_status   TEXT NOT NULL DEFAULT 'belum' CHECK (payment_status IN ('belum', 'lunas')),
  couple_label     TEXT NOT NULL,
  bride_name       TEXT NOT NULL DEFAULT '',
  groom_name       TEXT NOT NULL DEFAULT '',
  greeting         TEXT NOT NULL DEFAULT '',
  event_date       TEXT,              -- YYYY-MM-DD (waktu lokal acara)
  event_time       TEXT,              -- HH:MM (waktu lokal acara)
  timezone         TEXT NOT NULL DEFAULT 'Asia/Jakarta',
  venue_name       TEXT NOT NULL DEFAULT '',
  address          TEXT NOT NULL DEFAULT '',
  maps_url         TEXT NOT NULL DEFAULT '',
  lat              REAL,
  lng              REAL,
  help_whatsapp    TEXT NOT NULL DEFAULT '',
  photo_path       TEXT,
  photo_focus_x    REAL NOT NULL DEFAULT 50,
  photo_focus_y    REAL NOT NULL DEFAULT 35,
  photo_version    INTEGER NOT NULL DEFAULT 0,
  link_quota       INTEGER NOT NULL CHECK (link_quota > 0),
  active_until     TEXT NOT NULL,     -- YYYY-MM-DD, berlaku sampai akhir hari (WIB)
  idempotency_key  TEXT UNIQUE,
  created_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX idx_events_owner ON events(owner_user_id);

-- Satu undangan = satu penerima = satu pemakaian kuota
CREATE TABLE invitations (
  id                 TEXT PRIMARY KEY,
  event_id           TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  recipient_name     TEXT NOT NULL,
  pax                INTEGER NOT NULL CHECK (pax BETWEEN 1 AND 50),
  custom_salutation  TEXT NOT NULL DEFAULT '',
  sent_at            TEXT,
  rsvp               TEXT NOT NULL DEFAULT 'belum' CHECK (rsvp IN ('belum', 'hadir', 'tidak')),
  rsvp_at            TEXT,
  rsvp_source        TEXT CHECK (rsvp_source IN ('tamu', 'manual')),
  active_session_id  TEXT,            -- sesi browser yang memegang akses (NULL = belum diaktifkan)
  activated_at       TEXT,
  help_requested_at  TEXT,
  created_at         TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX idx_invitations_event ON invitations(event_id);

-- Batas kuota ditegakkan di database, bukan hanya di aplikasi
CREATE TRIGGER trg_invitation_quota
BEFORE INSERT ON invitations
WHEN (SELECT COUNT(*) FROM invitations WHERE event_id = NEW.event_id)
     >= (SELECT link_quota FROM events WHERE id = NEW.event_id)
BEGIN
  SELECT RAISE(ABORT, 'QUOTA_EXCEEDED');
END;

CREATE TRIGGER trg_event_quota_floor
BEFORE UPDATE OF link_quota ON events
WHEN NEW.link_quota < (SELECT COUNT(*) FROM invitations WHERE event_id = NEW.id)
BEGIN
  SELECT RAISE(ABORT, 'QUOTA_BELOW_USAGE');
END;

-- URL tamu. Ganti link = nonaktifkan baris lama dan buat baris baru untuk undangan yang sama.
CREATE TABLE invitation_links (
  token          TEXT PRIMARY KEY,   -- 32 byte acak, base64url
  invitation_id  TEXT NOT NULL REFERENCES invitations(id) ON DELETE CASCADE,
  active         INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
  created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  revoked_at     TEXT
);
CREATE INDEX idx_links_invitation ON invitation_links(invitation_id);
CREATE UNIQUE INDEX idx_links_one_active ON invitation_links(invitation_id) WHERE active = 1;

-- Sesi browser tamu (hanya hash rahasia yang disimpan)
CREATE TABLE guest_sessions (
  id             TEXT PRIMARY KEY,
  invitation_id  TEXT NOT NULL REFERENCES invitations(id) ON DELETE CASCADE,
  secret_hash    TEXT NOT NULL UNIQUE,
  created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  revoked_at     TEXT
);
CREATE INDEX idx_guest_sessions_inv ON guest_sessions(invitation_id);
