-- Tema Sepucuk Surat dalam enam warna. Hanya menambah: kolom theme diganti dengan CHECK baru (semua tema lama +
-- enam tema sepucuk-*), view penjualan dibuat ulang dengan isi yang sama. Foto dan video memakai tabel dari 031.
DROP VIEW all_reported_sales;
DROP VIEW reported_sales;

ALTER TABLE events ADD COLUMN next_theme TEXT NOT NULL DEFAULT 'klasik' CHECK (next_theme IN ('klasik', 'burgundy', 'tirai-beludru', 'taman-pegunungan', 'minangkabau', 'sakura-fuji', 'taman-kertas', 'malam-lentera', 'gapura-bali', 'wayang-kulit', 'panggung-cat-air', 'bilik-foto', 'kamera-instan', 'tuas-cinta', 'cahaya-akad', 'sinema-kita', 'kabut-pagi', 'sepucuk-putih', 'sepucuk-hitam', 'sepucuk-maroon', 'sepucuk-midnight', 'sepucuk-pink', 'sepucuk-cokelat'));
UPDATE events SET next_theme = theme WHERE theme != 'klasik';
ALTER TABLE events DROP COLUMN theme;
ALTER TABLE events RENAME COLUMN next_theme TO theme;

ALTER TABLE checkouts ADD COLUMN next_theme TEXT NOT NULL DEFAULT 'klasik' CHECK (next_theme IN ('klasik', 'burgundy', 'tirai-beludru', 'taman-pegunungan', 'minangkabau', 'sakura-fuji', 'taman-kertas', 'malam-lentera', 'gapura-bali', 'wayang-kulit', 'panggung-cat-air', 'bilik-foto', 'kamera-instan', 'tuas-cinta', 'cahaya-akad', 'sinema-kita', 'kabut-pagi', 'sepucuk-putih', 'sepucuk-hitam', 'sepucuk-maroon', 'sepucuk-midnight', 'sepucuk-pink', 'sepucuk-cokelat'));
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

-- Draf: tidak tampil di toko. Paket Premium dulu (tema ini memakai foto); bisa diubah di Admin > Desain.
INSERT INTO designs (slug, theme, name_id, name_en, desc_id, desc_en, category, colors, packages, thumbnail_url, published, sort_order, published_at)
VALUES ('sepucuk-putih', 'sepucuk-putih', 'Sepucuk Surat Putih', 'Sepucuk Surat White',
        'Kartu vintage dalam amplop putih. Tamu mengetuk segel lilin, amplop terbuka, dan kartunya naik menjadi halaman: nama melengkung, foto hitam putih di bingkai oval, akad dan resepsi, RSVP, dan amplop digital.',
        'A vintage card in a white envelope. Guests tap the wax seal, the envelope opens and the card rises into the page: curved names, black-and-white oval photos, ceremony and reception, RSVP and a digital gift envelope.',
        'vintage', 'white,cream', 'potret', '/themes/sepucuk-surat/putih/sampul.webp', 0, 170, NULL),
       ('sepucuk-hitam', 'sepucuk-hitam', 'Sepucuk Surat Hitam', 'Sepucuk Surat Black',
        'Kartu vintage dalam amplop hitam. Tamu mengetuk segel lilin, amplop terbuka, dan kartunya naik menjadi halaman: nama melengkung, foto hitam putih di bingkai oval, akad dan resepsi, RSVP, dan amplop digital.',
        'A vintage card in a black envelope. Guests tap the wax seal, the envelope opens and the card rises into the page: curved names, black-and-white oval photos, ceremony and reception, RSVP and a digital gift envelope.',
        'vintage', 'black,cream', 'potret', '/themes/sepucuk-surat/hitam/sampul.webp', 0, 171, NULL),
       ('sepucuk-maroon', 'sepucuk-maroon', 'Sepucuk Surat Merah Maroon', 'Sepucuk Surat Maroon',
        'Kartu vintage dalam amplop merah maroon. Tamu mengetuk segel lilin, amplop terbuka, dan kartunya naik menjadi halaman: nama melengkung, foto hitam putih di bingkai oval, akad dan resepsi, RSVP, dan amplop digital.',
        'A vintage card in a maroon envelope. Guests tap the wax seal, the envelope opens and the card rises into the page: curved names, black-and-white oval photos, ceremony and reception, RSVP and a digital gift envelope.',
        'vintage', 'maroon,cream', 'potret', '/themes/sepucuk-surat/maroon/sampul.webp', 0, 172, NULL),
       ('sepucuk-midnight', 'sepucuk-midnight', 'Sepucuk Surat Midnight Blue', 'Sepucuk Surat Midnight Blue',
        'Kartu vintage dalam amplop midnight blue. Tamu mengetuk segel lilin, amplop terbuka, dan kartunya naik menjadi halaman: nama melengkung, foto hitam putih di bingkai oval, akad dan resepsi, RSVP, dan amplop digital.',
        'A vintage card in a midnight blue envelope. Guests tap the wax seal, the envelope opens and the card rises into the page: curved names, black-and-white oval photos, ceremony and reception, RSVP and a digital gift envelope.',
        'vintage', 'navy,cream', 'potret', '/themes/sepucuk-surat/midnight/sampul.webp', 0, 173, NULL),
       ('sepucuk-pink', 'sepucuk-pink', 'Sepucuk Surat Soft Pink', 'Sepucuk Surat Soft Pink',
        'Kartu vintage dalam amplop soft pink. Tamu mengetuk segel lilin, amplop terbuka, dan kartunya naik menjadi halaman: nama melengkung, foto hitam putih di bingkai oval, akad dan resepsi, RSVP, dan amplop digital.',
        'A vintage card in a soft pink envelope. Guests tap the wax seal, the envelope opens and the card rises into the page: curved names, black-and-white oval photos, ceremony and reception, RSVP and a digital gift envelope.',
        'vintage', 'pink,cream', 'potret', '/themes/sepucuk-surat/pink/sampul.webp', 0, 174, NULL),
       ('sepucuk-cokelat', 'sepucuk-cokelat', 'Sepucuk Surat Dark Brown', 'Sepucuk Surat Dark Brown',
        'Kartu vintage dalam amplop dark brown. Tamu mengetuk segel lilin, amplop terbuka, dan kartunya naik menjadi halaman: nama melengkung, foto hitam putih di bingkai oval, akad dan resepsi, RSVP, dan amplop digital.',
        'A vintage card in a dark brown envelope. Guests tap the wax seal, the envelope opens and the card rises into the page: curved names, black-and-white oval photos, ceremony and reception, RSVP and a digital gift envelope.',
        'vintage', 'brown,cream', 'potret', '/themes/sepucuk-surat/cokelat/sampul.webp', 0, 175, NULL);
