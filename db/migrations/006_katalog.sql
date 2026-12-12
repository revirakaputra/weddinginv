-- Katalog desain etalase. Setiap desain memakai salah satu "renderer" tema yang ada di kode
-- (kolom theme), sehingga penjual bisa menambah varian/metadata tanpa mengubah halaman tamu.
CREATE TABLE designs (
  slug          TEXT PRIMARY KEY CHECK (slug GLOB '[a-z0-9]*' AND length(slug) BETWEEN 2 AND 48),
  theme         TEXT NOT NULL,                 -- renderer: 'klasik' | 'burgundy'
  name_id       TEXT NOT NULL,
  name_en       TEXT NOT NULL,
  desc_id       TEXT NOT NULL DEFAULT '',
  desc_en       TEXT NOT NULL DEFAULT '',
  category      TEXT NOT NULL DEFAULT 'classic',
  colors        TEXT NOT NULL DEFAULT '',      -- daftar dipisah koma, mis. 'burgundy,gold'
  packages      TEXT NOT NULL DEFAULT 'klasik,potret',
  thumbnail_url TEXT,                          -- kosong = gambar bawaan renderer
  gallery       TEXT NOT NULL DEFAULT '[]',    -- JSON array URL gambar pratinjau
  demo_url      TEXT,                          -- kosong = /desain/<slug>/pratinjau
  featured      INTEGER NOT NULL DEFAULT 0 CHECK (featured IN (0, 1)),
  published     INTEGER NOT NULL DEFAULT 0 CHECK (published IN (0, 1)),
  sort_order    INTEGER NOT NULL DEFAULT 100,
  published_at  TEXT,
  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX designs_pub ON designs (published, sort_order);

INSERT INTO designs (slug, theme, name_id, name_en, desc_id, desc_en, category, colors, featured, published, sort_order, published_at) VALUES
  ('klasik', 'klasik', 'Klasik', 'Classic',
   'Kertas krem, ornamen batik & bunga emas. Lembut dan elegan.',
   'Cream paper with batik ornaments and gold florals. Soft and elegant.',
   'classic', 'cream,gold,sage', 1, 1, 10, '2026-01-01T00:00:00.000Z'),
  ('burgundy', 'burgundy', 'Vintage Burgundy', 'Vintage Burgundy',
   'Intro pintu kayu 3D yang terbuka, bunga marun, dan partikel emas.',
   '3D wooden door intro that swings open, burgundy florals and gold particles.',
   'vintage', 'burgundy,gold', 1, 1, 20, '2026-12-10T00:00:00.000Z');

ALTER TABLE checkouts ADD COLUMN design_slug TEXT;
UPDATE checkouts SET design_slug = theme WHERE design_slug IS NULL;
