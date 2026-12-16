-- Tirai Beludru versi 3D: gambar sampul dan deskripsi baru. Deskripsi yang sudah diubah admin dibiarkan.
UPDATE designs SET thumbnail_url = '/themes/tirai-beludru/sampul.webp'
WHERE slug = 'tirai-beludru' AND thumbnail_url IS NULL;
UPDATE designs
SET desc_id = 'Tirai beludru marun tersibak ke balairung 3D, tempat sepasang pengantin berdansa waltz di bawah lampu kristal.',
    desc_en = 'Burgundy velvet drapes part onto a 3D ballroom where the couple waltzes beneath a crystal chandelier.'
WHERE slug = 'tirai-beludru' AND desc_id = 'Tirai beludru marun tersibak dari bawah dan membuka ruang pesta bercahaya lilin.';
