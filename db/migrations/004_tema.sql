-- Tema tampilan undangan per acara. 'klasik' = tampilan kertas krem yang sudah ada;
-- 'burgundy' = Vintage Burgundy dengan intro pintu 3D.
ALTER TABLE events ADD COLUMN theme TEXT NOT NULL DEFAULT 'klasik' CHECK (theme IN ('klasik', 'burgundy'));
