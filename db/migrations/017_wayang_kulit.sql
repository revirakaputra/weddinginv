ALTER TABLE events ADD COLUMN next_theme TEXT NOT NULL DEFAULT 'klasik' CHECK (next_theme IN ('klasik', 'burgundy', 'tirai-beludru', 'taman-pegunungan', 'minangkabau', 'sakura-fuji', 'taman-kertas', 'malam-lentera', 'gapura-bali', 'wayang-kulit'));
UPDATE events SET next_theme = theme WHERE theme != 'klasik';
ALTER TABLE events DROP COLUMN theme;
ALTER TABLE events RENAME COLUMN next_theme TO theme;

ALTER TABLE checkouts ADD COLUMN next_theme TEXT NOT NULL DEFAULT 'klasik' CHECK (next_theme IN ('klasik', 'burgundy', 'tirai-beludru', 'taman-pegunungan', 'minangkabau', 'sakura-fuji', 'taman-kertas', 'malam-lentera', 'gapura-bali', 'wayang-kulit'));
UPDATE checkouts SET next_theme = theme WHERE theme != 'klasik';
ALTER TABLE checkouts DROP COLUMN theme;
ALTER TABLE checkouts RENAME COLUMN next_theme TO theme;

INSERT INTO designs (slug, theme, name_id, name_en, desc_id, desc_en, category, colors, thumbnail_url, published, sort_order, published_at)
VALUES ('wayang-kulit', 'wayang-kulit', 'Wayang Kulit', 'Shadow Puppet',
        'Gunungan terbelah di depan kelir, lalu tamu memasuki halaman keraton dengan pendopo joglo dan sepasang wayang pengantin dalam 3D.',
        'A gunungan puppet splits before a lamplit screen and leads guests into a Javanese palace courtyard, where a bridal pair of puppets waits in 3D.',
        'traditional', 'burgundy,gold,cream', '/themes/wayang-kulit/sampul.webp', 1, 90, strftime('%Y-%m-%dT%H:%M:%fZ','now'));
