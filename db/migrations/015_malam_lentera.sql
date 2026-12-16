ALTER TABLE events ADD COLUMN next_theme TEXT NOT NULL DEFAULT 'klasik' CHECK (next_theme IN ('klasik', 'burgundy', 'tirai-beludru', 'taman-pegunungan', 'minangkabau', 'sakura-fuji', 'taman-kertas', 'malam-lentera'));
UPDATE events SET next_theme = theme WHERE theme != 'klasik';
ALTER TABLE events DROP COLUMN theme;
ALTER TABLE events RENAME COLUMN next_theme TO theme;

ALTER TABLE checkouts ADD COLUMN next_theme TEXT NOT NULL DEFAULT 'klasik' CHECK (next_theme IN ('klasik', 'burgundy', 'tirai-beludru', 'taman-pegunungan', 'minangkabau', 'sakura-fuji', 'taman-kertas', 'malam-lentera'));
UPDATE checkouts SET next_theme = theme WHERE theme != 'klasik';
ALTER TABLE checkouts DROP COLUMN theme;
ALTER TABLE checkouts RENAME COLUMN next_theme TO theme;

INSERT INTO designs (slug, theme, name_id, name_en, desc_id, desc_en, category, colors, thumbnail_url, published, sort_order, published_at)
VALUES ('malam-lentera', 'malam-lentera', 'Malam Lentera', 'Lantern Night',
        'Lentera kertas raksasa terbuka, lalu membawa tamu ke danau malam 3D dengan bale kambang, teratai, dan ratusan lentera terbang.',
        'A giant paper lantern opens and leads guests onto a 3D night lake with a floating pavilion, lotuses, and hundreds of rising lanterns.',
        'luxury', 'navy,gold,purple', '/themes/malam-lentera/sampul.webp', 1, 70, strftime('%Y-%m-%dT%H:%M:%fZ','now'));
