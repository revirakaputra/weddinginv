ALTER TABLE events ADD COLUMN next_theme TEXT NOT NULL DEFAULT 'klasik' CHECK (next_theme IN ('klasik', 'burgundy', 'tirai-beludru', 'taman-pegunungan'));
UPDATE events SET next_theme = theme WHERE theme != 'klasik';
ALTER TABLE events DROP COLUMN theme;
ALTER TABLE events RENAME COLUMN next_theme TO theme;

ALTER TABLE checkouts ADD COLUMN next_theme TEXT NOT NULL DEFAULT 'klasik' CHECK (next_theme IN ('klasik', 'burgundy', 'tirai-beludru', 'taman-pegunungan'));
UPDATE checkouts SET next_theme = theme WHERE theme != 'klasik';
ALTER TABLE checkouts DROP COLUMN theme;
ALTER TABLE checkouts RENAME COLUMN next_theme TO theme;

INSERT INTO designs (slug, theme, name_id, name_en, desc_id, desc_en, category, colors, featured, published, sort_order, published_at)
VALUES ('taman-pegunungan', 'taman-pegunungan', 'Taman Pegunungan', 'Mountain Garden',
        'Pepohonan terbuka menyingkap rumah panggung, taman bunga, dan kabut yang mengalir di lembah pegunungan.',
        'A grove parts to reveal a wooden stilt house, a flower garden and mist drifting across a mountain valley.',
        'luxury', 'sage,cream,burgundy', 1, 1, 40, strftime('%Y-%m-%dT%H:%M:%fZ','now'));
