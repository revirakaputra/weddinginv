ALTER TABLE events ADD COLUMN next_theme TEXT NOT NULL DEFAULT 'klasik' CHECK (next_theme IN ('klasik', 'burgundy', 'tirai-beludru', 'taman-pegunungan', 'minangkabau', 'sakura-fuji', 'taman-kertas', 'malam-lentera', 'gapura-bali', 'wayang-kulit', 'panggung-cat-air'));
UPDATE events SET next_theme = theme WHERE theme != 'klasik';
ALTER TABLE events DROP COLUMN theme;
ALTER TABLE events RENAME COLUMN next_theme TO theme;

ALTER TABLE checkouts ADD COLUMN next_theme TEXT NOT NULL DEFAULT 'klasik' CHECK (next_theme IN ('klasik', 'burgundy', 'tirai-beludru', 'taman-pegunungan', 'minangkabau', 'sakura-fuji', 'taman-kertas', 'malam-lentera', 'gapura-bali', 'wayang-kulit', 'panggung-cat-air'));
UPDATE checkouts SET next_theme = theme WHERE theme != 'klasik';
ALTER TABLE checkouts DROP COLUMN theme;
ALTER TABLE checkouts RENAME COLUMN next_theme TO theme;

INSERT INTO designs (slug, theme, name_id, name_en, desc_id, desc_en, category, colors, thumbnail_url, published, sort_order, published_at)
VALUES ('panggung-cat-air', 'panggung-cat-air', 'Panggung Cat Air', 'Watercolor Stage',
        'Tirai merah cat air terangkat ke gapura batu, nama mempelai tertulis seperti kaligrafi, dan sepasang merpati membentangkan kain bertanggal.',
        'A red watercolor curtain rises on a stone arch, the couple''s names write in like calligraphy, and two doves unfurl a banner with the date.',
        'luxury', 'burgundy,cream,sage', '/themes/panggung-cat-air/sampul.webp', 1, 100, strftime('%Y-%m-%dT%H:%M:%fZ','now'));
