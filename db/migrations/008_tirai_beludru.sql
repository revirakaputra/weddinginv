-- Perluas pilihan tema sambil mempertahankan nilai pada acara dan checkout yang sudah ada.
ALTER TABLE events ADD COLUMN next_theme TEXT NOT NULL DEFAULT 'klasik' CHECK (next_theme IN ('klasik', 'burgundy', 'tirai-beludru'));
UPDATE events SET next_theme = theme WHERE theme != 'klasik';
ALTER TABLE events DROP COLUMN theme;
ALTER TABLE events RENAME COLUMN next_theme TO theme;

ALTER TABLE checkouts ADD COLUMN next_theme TEXT NOT NULL DEFAULT 'klasik' CHECK (next_theme IN ('klasik', 'burgundy', 'tirai-beludru'));
UPDATE checkouts SET next_theme = theme WHERE theme != 'klasik';
ALTER TABLE checkouts DROP COLUMN theme;
ALTER TABLE checkouts RENAME COLUMN next_theme TO theme;

INSERT INTO designs (slug, theme, name_id, name_en, desc_id, desc_en, category, colors, published, sort_order, published_at)
VALUES ('tirai-beludru', 'tirai-beludru', 'Tirai Beludru', 'Velvet Curtain',
        'Tirai beludru marun tersibak dari bawah dan membuka ruang pesta bercahaya lilin.',
        'Burgundy velvet drapes pull open from the hem to reveal a candlelit ballroom.',
        'luxury', 'burgundy,gold', 1, 30, strftime('%Y-%m-%dT%H:%M:%fZ','now'));
