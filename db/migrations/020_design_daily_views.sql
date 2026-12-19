-- Pengunjung unik per hari (WIB) untuk tiap tahap toko dan tiap desain.
-- storefront_activity tetap menyimpan hitungan bulanan; tabel ini menambah rincian harian
-- mulai saat migration ini dijalankan (kunjungan sebelumnya tidak punya data harian).
CREATE TABLE storefront_daily (
  day            TEXT NOT NULL,
  stage          TEXT NOT NULL CHECK (stage IN ('showcase', 'design', 'preview', 'checkout')),
  design_slug    TEXT NOT NULL DEFAULT '',
  visitor_hash   TEXT NOT NULL,
  PRIMARY KEY (day, stage, design_slug, visitor_hash)
) WITHOUT ROWID;
