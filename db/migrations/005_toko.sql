-- Toko showcase: pembelian mandiri lewat Midtrans, kode diskon, pop-up promo, email link akses.

-- Satu baris = satu percobaan pembelian. id dipakai sebagai order_id di Midtrans.
CREATE TABLE checkouts (
  id             TEXT PRIMARY KEY,
  email          TEXT NOT NULL COLLATE NOCASE,
  name           TEXT NOT NULL,
  couple_label   TEXT NOT NULL,
  event_date     TEXT NOT NULL,
  package_code   TEXT NOT NULL REFERENCES packages(code),
  theme          TEXT NOT NULL CHECK (theme IN ('klasik', 'burgundy')),
  locale         TEXT NOT NULL CHECK (locale IN ('id', 'en')),
  price_idr      INTEGER NOT NULL,
  discount_code  TEXT,
  discount_idr   INTEGER NOT NULL DEFAULT 0,
  amount_idr     INTEGER NOT NULL CHECK (amount_idr >= 0),
  status         TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'failed', 'expired')),
  payment_type   TEXT,
  event_id       TEXT REFERENCES events(id),
  email_sent_at  TEXT,
  email_error    TEXT,
  created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  paid_at        TEXT
);
CREATE INDEX idx_checkouts_status ON checkouts(status);

CREATE TABLE discount_codes (
  code        TEXT PRIMARY KEY,               -- huruf besar, tanpa spasi
  percent     INTEGER NOT NULL CHECK (percent BETWEEN 1 AND 100),
  max_uses    INTEGER CHECK (max_uses IS NULL OR max_uses > 0),
  used_count  INTEGER NOT NULL DEFAULT 0,
  expires_on  TEXT,                           -- YYYY-MM-DD, berlaku sampai akhir hari (WIB)
  active      INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

-- Pengaturan toko sebagai pasangan kunci-nilai (JSON). Kunci: 'promo'.
CREATE TABLE settings (
  key    TEXT PRIMARY KEY,
  value  TEXT NOT NULL
);

-- Pesanan dari toko langsung lunas; pesanan lama yang belum lunas dianggap lunas
-- karena status pembayaran tidak lagi dikelola manual.
UPDATE events SET payment_status = 'lunas';
