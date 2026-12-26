-- Tema Jalan Berdua. Hanya menambah: kolom theme diganti dengan CHECK baru (semua tema lama + jalan-berdua),
-- view penjualan dibuat ulang dengan isi yang sama. Foto dan video memakai tabel dari 031.
DROP VIEW all_reported_sales;
DROP VIEW reported_sales;

ALTER TABLE events ADD COLUMN next_theme TEXT NOT NULL DEFAULT 'klasik' CHECK (next_theme IN ('klasik', 'burgundy', 'tirai-beludru', 'taman-pegunungan', 'minangkabau', 'sakura-fuji', 'taman-kertas', 'malam-lentera', 'gapura-bali', 'wayang-kulit', 'panggung-cat-air', 'bilik-foto', 'kamera-instan', 'tuas-cinta', 'cahaya-akad', 'sinema-kita', 'kabut-pagi', 'sepucuk-putih', 'sepucuk-hitam', 'sepucuk-maroon', 'sepucuk-midnight', 'sepucuk-pink', 'sepucuk-cokelat', 'jalan-berdua'));
UPDATE events SET next_theme = theme WHERE theme != 'klasik';
ALTER TABLE events DROP COLUMN theme;
ALTER TABLE events RENAME COLUMN next_theme TO theme;

ALTER TABLE checkouts ADD COLUMN next_theme TEXT NOT NULL DEFAULT 'klasik' CHECK (next_theme IN ('klasik', 'burgundy', 'tirai-beludru', 'taman-pegunungan', 'minangkabau', 'sakura-fuji', 'taman-kertas', 'malam-lentera', 'gapura-bali', 'wayang-kulit', 'panggung-cat-air', 'bilik-foto', 'kamera-instan', 'tuas-cinta', 'cahaya-akad', 'sinema-kita', 'kabut-pagi', 'sepucuk-putih', 'sepucuk-hitam', 'sepucuk-maroon', 'sepucuk-midnight', 'sepucuk-pink', 'sepucuk-cokelat', 'jalan-berdua'));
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

-- Draf: tidak tampil di toko. Paket Premium dulu, sama seperti tema foto lain; bisa diubah di Admin > Desain.
INSERT INTO designs (slug, theme, name_id, name_en, desc_id, desc_en, category, colors, packages, thumbnail_url, published, sort_order, published_at)
VALUES ('jalan-berdua', 'jalan-berdua', 'Jalan Berdua', 'Jalan Berdua',
        'Lukisan taman dengan jalan menuju pendopo. Mobil pengantin menjauh di jalan, lalu nama kalian ditulis dengan pena. Foto dalam bingkai sapuan kuas, akad dan resepsi, RSVP, dan amplop digital.',
        'A painted garden with a road to a pavilion. The wedding car drives off down the road, then your names are written in pen. Photos in brushstroke frames, ceremony and reception, RSVP and a digital gift envelope.',
        'vintage', 'cream,yellow,maroon', 'potret', '/themes/jalan-berdua/sampul.webp', 0, 180, NULL);
