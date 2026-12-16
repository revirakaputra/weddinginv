ALTER TABLE events ADD COLUMN next_theme TEXT NOT NULL DEFAULT 'klasik' CHECK (next_theme IN ('klasik', 'burgundy', 'tirai-beludru', 'taman-pegunungan', 'minangkabau', 'sakura-fuji', 'taman-kertas', 'malam-lentera', 'gapura-bali'));
UPDATE events SET next_theme = theme WHERE theme != 'klasik';
ALTER TABLE events DROP COLUMN theme;
ALTER TABLE events RENAME COLUMN next_theme TO theme;

ALTER TABLE checkouts ADD COLUMN next_theme TEXT NOT NULL DEFAULT 'klasik' CHECK (next_theme IN ('klasik', 'burgundy', 'tirai-beludru', 'taman-pegunungan', 'minangkabau', 'sakura-fuji', 'taman-kertas', 'malam-lentera', 'gapura-bali'));
UPDATE checkouts SET next_theme = theme WHERE theme != 'klasik';
ALTER TABLE checkouts DROP COLUMN theme;
ALTER TABLE checkouts RENAME COLUMN next_theme TO theme;

INSERT INTO designs (slug, theme, name_id, name_en, desc_id, desc_en, category, colors, thumbnail_url, published, sort_order, published_at)
VALUES ('gapura-bali', 'gapura-bali', 'Gapura Bali', 'Bali Gateway',
        'Candi bentar terbelah, lalu tamu berjalan di antara penjor menuju pura meru, sawah terasering, dan Gunung Agung dalam 3D.',
        'A split temple gate opens and leads guests past penjor poles to a meru shrine, rice terraces, and Mount Agung in 3D.',
        'traditional', 'gold,green,burgundy', '/themes/gapura-bali/sampul.webp', 1, 80, strftime('%Y-%m-%dT%H:%M:%fZ','now'));
