-- Nama paket baru (hanya label; kode 'klasik' dan 'potret' tetap supaya pesanan lama aman)
UPDATE packages SET name = 'Paket Biasa',
  description = 'Undangan berbasis tulisan dengan bingkai dan ornamen floral.'
  WHERE code = 'klasik';
UPDATE packages SET name = 'Paket Premium',
  description = 'Semua fungsi Paket Biasa ditambah foto pasangan dan chat dengan penjual.'
  WHERE code = 'potret';
