ALTER TABLE events ADD COLUMN next_theme TEXT NOT NULL DEFAULT 'klasik' CHECK (next_theme IN ('klasik', 'burgundy', 'tirai-beludru', 'taman-pegunungan', 'minangkabau'));
UPDATE events SET next_theme = theme WHERE theme != 'klasik';
ALTER TABLE events DROP COLUMN theme;
ALTER TABLE events RENAME COLUMN next_theme TO theme;

ALTER TABLE checkouts ADD COLUMN next_theme TEXT NOT NULL DEFAULT 'klasik' CHECK (next_theme IN ('klasik', 'burgundy', 'tirai-beludru', 'taman-pegunungan', 'minangkabau'));
UPDATE checkouts SET next_theme = theme WHERE theme != 'klasik';
ALTER TABLE checkouts DROP COLUMN theme;
ALTER TABLE checkouts RENAME COLUMN next_theme TO theme;

CREATE TABLE event_portraits (
  event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('bride', 'groom')),
  path TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (event_id, role)
);

INSERT INTO designs (slug, theme, name_id, name_en, desc_id, desc_en, category, colors, packages, thumbnail_url, published, sort_order, published_at)
VALUES ('minangkabau', 'minangkabau', 'Adat Minangkabau', 'Minangkabau Heritage',
        'Pintu ukir marun terbuka menuju Rumah Gadang. Foto kedua mempelai ditampilkan bergantian dengan rangkaian bunga beranimasi.',
        'Carved burgundy doors reveal a Rumah Gadang landscape, followed by two individual wedding portraits framed by animated florals.',
        'luxury', 'burgundy,gold,cream', 'potret', '/themes/minangkabau/landskap-utama.webp',
        1, 40, strftime('%Y-%m-%dT%H:%M:%fZ','now'));
