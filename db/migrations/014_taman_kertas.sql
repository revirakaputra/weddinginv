ALTER TABLE events ADD COLUMN next_theme TEXT NOT NULL DEFAULT 'klasik' CHECK (next_theme IN ('klasik', 'burgundy', 'tirai-beludru', 'taman-pegunungan', 'minangkabau', 'sakura-fuji', 'taman-kertas'));
UPDATE events SET next_theme = theme WHERE theme != 'klasik';
ALTER TABLE events DROP COLUMN theme;
ALTER TABLE events RENAME COLUMN next_theme TO theme;

ALTER TABLE checkouts ADD COLUMN next_theme TEXT NOT NULL DEFAULT 'klasik' CHECK (next_theme IN ('klasik', 'burgundy', 'tirai-beludru', 'taman-pegunungan', 'minangkabau', 'sakura-fuji', 'taman-kertas'));
UPDATE checkouts SET next_theme = theme WHERE theme != 'klasik';
ALTER TABLE checkouts DROP COLUMN theme;
ALTER TABLE checkouts RENAME COLUMN next_theme TO theme;

INSERT INTO designs (slug, theme, name_id, name_en, desc_id, desc_en, category, colors, thumbnail_url, published, sort_order, published_at)
VALUES ('taman-kertas', 'taman-kertas', 'Taman Kertas', 'Paper Garden',
        'Bunga kertas raksasa mekar, lalu membawa tamu masuk ke taman kertas 3D dengan gazebo, burung, dan kelopak beterbangan.',
        'A giant paper flower blooms and leads guests into a 3D paper garden with a gazebo, birds, and drifting petals.',
        'floral', 'coral,green,cream', '/themes/taman-kertas/sampul.webp', 1, 60, strftime('%Y-%m-%dT%H:%M:%fZ','now'));
