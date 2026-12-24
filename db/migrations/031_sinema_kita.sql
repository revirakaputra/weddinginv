-- Tema Sinema Kita: galeri foto per acara dan video prewedding. Hanya menambah; kolom theme diganti dengan CHECK baru
-- (berisi semua tema lama + sinema-kita) dan view penjualan dibuat ulang dengan isi yang sama.
DROP VIEW all_reported_sales;
DROP VIEW reported_sales;

ALTER TABLE events ADD COLUMN next_theme TEXT NOT NULL DEFAULT 'klasik' CHECK (next_theme IN ('klasik', 'burgundy', 'tirai-beludru', 'taman-pegunungan', 'minangkabau', 'sakura-fuji', 'taman-kertas', 'malam-lentera', 'gapura-bali', 'wayang-kulit', 'panggung-cat-air', 'bilik-foto', 'kamera-instan', 'tuas-cinta', 'cahaya-akad', 'sinema-kita'));
UPDATE events SET next_theme = theme WHERE theme != 'klasik';
ALTER TABLE events DROP COLUMN theme;
ALTER TABLE events RENAME COLUMN next_theme TO theme;

ALTER TABLE checkouts ADD COLUMN next_theme TEXT NOT NULL DEFAULT 'klasik' CHECK (next_theme IN ('klasik', 'burgundy', 'tirai-beludru', 'taman-pegunungan', 'minangkabau', 'sakura-fuji', 'taman-kertas', 'malam-lentera', 'gapura-bali', 'wayang-kulit', 'panggung-cat-air', 'bilik-foto', 'kamera-instan', 'tuas-cinta', 'cahaya-akad', 'sinema-kita'));
UPDATE checkouts SET next_theme = theme WHERE theme != 'klasik';
ALTER TABLE checkouts DROP COLUMN theme;
ALTER TABLE checkouts RENAME COLUMN next_theme TO theme;

CREATE VIEW reported_sales AS
SELECT id, 'Website' AS channel, paid_at, package_code, COALESCE(design_slug, theme) AS design_slug,
       amount_idr, price_idr, discount_idr, 0 AS platform_fee
FROM checkouts WHERE status = 'paid' AND payment_type IS NOT 'simulasi'
UNION ALL
SELECT id, external_channel, external_paid_at, external_package, external_design,
       external_amount, external_amount, 0, external_fee
FROM events WHERE external_paid_at IS NOT NULL;

CREATE VIEW all_reported_sales AS
SELECT * FROM reported_sales
UNION ALL
SELECT id, channel, paid_at, package_code, design_slug, amount_idr, amount_idr, 0, platform_fee
FROM removed_event_sales;

-- Galeri foto Sinema Kita (maksimal 7 per acara, dibatasi di aplikasi). focus_x/focus_y = titik (0-100) yang dijaga
-- tetap di tengah layar, dipilih pembeli dengan mengetuk wajah pasangan.
CREATE TABLE event_gallery (
  id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  path TEXT NOT NULL,
  focus_x INTEGER NOT NULL DEFAULT 50 CHECK (focus_x BETWEEN 0 AND 100),
  focus_y INTEGER NOT NULL DEFAULT 40 CHECK (focus_y BETWEEN 0 AND 100),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE INDEX event_gallery_event ON event_gallery (event_id, sort_order);

-- Video prewedding: link YouTube (disimpan ID videonya saja) atau file unggahan di R2.
ALTER TABLE events ADD COLUMN video_youtube TEXT;
ALTER TABLE events ADD COLUMN video_path TEXT;
ALTER TABLE events ADD COLUMN video_type TEXT;
ALTER TABLE events ADD COLUMN video_version INTEGER NOT NULL DEFAULT 0;

-- Draf: tidak tampil di toko. Ditawarkan untuk Paket Premium dulu; bisa diubah di Admin > Desain.
INSERT INTO designs (slug, theme, name_id, name_en, desc_id, desc_en, category, colors, packages, thumbnail_url, published, sort_order, published_at)
VALUES ('sinema-kita', 'sinema-kita', 'Sinema Kita', 'Sinema Kita',
        'Foto kalian sendiri jadi latar penuh di tiap bagian, dengan pasangan selalu di tengah layar. Pembuka foto diam yang tenang, video prewedding dengan suara, lalu RSVP dan amplop digital.',
        'Your own photos fill the screen behind every section, with the couple kept in the centre. A calm still opening, a prewedding video with sound, then RSVP and a digital gift envelope.',
        'modern', 'white,sage,mist', 'potret', '/themes/sinema-kita/sampul.webp', 0, 150, NULL);
