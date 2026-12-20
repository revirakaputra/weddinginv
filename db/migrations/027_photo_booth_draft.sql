-- Tema bilik-foto tampil sebagai "Photo Booth" dan disimpan sebagai draf (tidak tampil di toko)
-- sampai pemilik toko menyetujui pratinjaunya. Terbitkan lewat halaman Desain penjual (centang Published).
UPDATE designs SET name_id = 'Photo Booth', name_en = 'Photo Booth', published = 0 WHERE slug = 'bilik-foto';
