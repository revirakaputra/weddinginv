ALTER TABLE events ADD COLUMN next_theme TEXT NOT NULL DEFAULT 'klasik' CHECK (next_theme IN ('klasik', 'burgundy', 'tirai-beludru', 'taman-pegunungan', 'minangkabau', 'sakura-fuji'));
UPDATE events SET next_theme = theme WHERE theme != 'klasik';
ALTER TABLE events DROP COLUMN theme;
ALTER TABLE events RENAME COLUMN next_theme TO theme;

ALTER TABLE checkouts ADD COLUMN next_theme TEXT NOT NULL DEFAULT 'klasik' CHECK (next_theme IN ('klasik', 'burgundy', 'tirai-beludru', 'taman-pegunungan', 'minangkabau', 'sakura-fuji'));
UPDATE checkouts SET next_theme = theme WHERE theme != 'klasik';
ALTER TABLE checkouts DROP COLUMN theme;
ALTER TABLE checkouts RENAME COLUMN next_theme TO theme;

INSERT INTO designs (slug, theme, name_id, name_en, desc_id, desc_en, category, colors, thumbnail_url, published, sort_order, published_at)
VALUES ('sakura-fuji', 'sakura-fuji', 'Sakura Fuji', 'Sakura Fuji',
        'Panel shoji terbuka menuju senja merah muda di Gunung Fuji dengan kelopak sakura berlapis dalam 3D.',
        'Shoji panels open onto pink twilight over Mount Fuji with drifting petals layered in 3D.',
        'luxury', 'pink,cream', '/themes/sakura/fuji.webp', 1, 50, strftime('%Y-%m-%dT%H:%M:%fZ','now'));
