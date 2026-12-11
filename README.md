# Undangan Digital

Aplikasi undangan pernikahan digital berbahasa Indonesia dengan tiga area dalam satu aplikasi:

| Area | URL | Pengguna |
|---|---|---|
| Dashboard penjual | `/admin` | Pemilik bisnis: membuat pesanan, akun client, paket, kuota, masa aktif |
| Dashboard client | `/dashboard` | Pasangan: Acara Saya, Daftar Tamu, Pratinjau |
| Halaman tamu | `/u/[token]` | Tamu: cover → "Buka Undangan" → detail & RSVP |

Login penjual dan client sama-sama lewat `/masuk` (diarahkan sesuai peran).

## Teknologi

- Next.js 15 (App Router), TypeScript, Tailwind CSS 4
- **SQLite / libSQL** (`@libsql/client`): di laptop memakai file lokal, saat online memakai **Turso** (SQLite di cloud).
  SQL dan migration (`db/migrations/`) sama persis untuk keduanya.
- **Cloudflare R2** untuk foto sampul saat online (bucket privat); di laptop foto disimpan di `data/uploads/`
- `sharp` untuk validasi & optimasi foto (diubah ke WebP, maks. 1800 px)
- Autentikasi sendiri: kata sandi scrypt, sesi di database, cookie HttpOnly

Semua aturan akses (peran, kepemilikan acara, kuota, penguncian) ditegakkan di server dan sebagian langsung di
database (trigger kuota, indeks unik link aktif). Operasi penting (tambah tamu, aktivasi "Buka Undangan", RSVP,
reset akses, ganti link) berjalan dalam satu transaksi. Tidak perlu Docker.

Versi Supabase yang sempat dibuat disimpan di folder `cadangan-supabase/` (tidak dipakai, tidak ikut build).

## Menjalankan di Windows

Syarat: Node.js 20+ (sudah diuji dengan Node 22). Tidak perlu Docker.

```powershell
npm install
```

```powershell
Copy-Item .env.example .env.local
```

```powershell
npm run db:migrate
```

```powershell
npm run db:seed
```

```powershell
npm run dev
```

Buka http://localhost:3000. Perintah `db:seed` mencetak semua akun demo dan link tamu demo.

Mode produksi lokal:

```powershell
npm run build
```

```powershell
npm run start
```

> Catatan: folder project ada di OneDrive. Sinkronisasi OneDrive pada `node_modules`/`.next` bisa memperlambat
> atau mengunci file saat instalasi. Jika `npm install` gagal dengan `EPERM`, jeda sinkronisasi OneDrive sementara
> atau pindahkan project ke folder di luar OneDrive (mis. `C:\Proyek\undangan`).

### Database

- Lokal: database `data/undangan.db` (atur lewat `DATABASE_URL=file:...`), foto `data/uploads/` (atur lewat `UPLOAD_DIR`).
- Online: isi `DATABASE_URL`/`DATABASE_AUTH_TOKEN` (Turso) dan variabel `R2_*` (lihat bagian **Online gratis**).
- Migration juga dijalankan otomatis saat aplikasi pertama kali membuka database; `npm run db:migrate` aman dijalankan berulang.
- `npm run db:seed` aman dijalankan berulang (tidak membuat data ganda) dan **menolak berjalan saat `NODE_ENV=production`**.
- `npm run db:reset` menghapus database & foto **lokal** (khusus development; menolak bila `DATABASE_URL` bukan `file:`), lalu jalankan migrate + seed lagi.

### Akun penjual pertama (tanpa data demo)

```powershell
npm run admin:create -- pemilik@bisnisanda.id "KataSandiKuat123" "Nama Bisnis"
```

Setelah itu semua pengelolaan (pesanan, akun client, paket & harga) dilakukan dari `/admin`.

## Akun & link demo (development)

| Peran | Email | Kata sandi |
|---|---|---|
| Penjual | `admin@undangan.test` | `admin12345` |
| Client A — Rani & Arga (Paket Potret) | `rani.arga@contoh.test` | `client12345` |
| Client B — Laras & Dimas (Paket Klasik) | `laras.dimas@contoh.test` | `client12345` |

Setiap acara demo memiliki tamu dengan kuota 1, 2, dan 4 orang. Link tamu dibuat acak; lihat keluaran
`npm run db:seed` (menjalankannya lagi akan mencetak ulang link yang sama).

## Alur utama

1. **Penjual** → `/admin` → **Buat pesanan**: isi nama pasangan, email client, pilih paket, kuota, tanggal acara/masa aktif.
   Tombol dikunci saat diproses dan setiap formulir membawa kunci idempotensi, jadi klik ganda tidak membuat pesanan ganda.
   Akun client dan acara dibuat dalam satu transaksi: jika gagal, tidak ada data setengah jadi dan formulir bisa dikirim ulang.
2. Setelah tersimpan muncul **link akses sekali pakai** (berlaku 7 hari). Salin dan kirim sendiri ke client.
   Tidak ada email yang dikirim. Link baru bisa dibuat kapan saja dari detail pesanan (juga untuk lupa kata sandi).
3. **Client** membuka link → "Masuk ke dashboard" → membuat kata sandi → mengisi **Acara Saya** (nama, kalimat undangan,
   tanggal/jam/zona waktu, tempat, alamat, link Google Maps, WhatsApp bantuan, foto untuk Potret).
4. **Daftar Tamu**: tambah satu atau banyak baris, atau **Tempel dari Excel** (kolom nama + jumlah orang). Validasi per baris;
   penyimpanan bersifat semua-atau-tidak-sama-sekali dan dibatasi sisa kuota.
5. Per tamu: salin link, **WhatsApp** (pesan siap kirim, client yang menekan kirim), centang **Sudah dikirim**, edit/sapaan khusus,
   pratinjau, catat RSVP manual, **Reset akses**, **Ganti link**, hapus (hanya untuk tamu yang belum dikirim/dibuka/menjawab).
6. **Tamu** membuka link → cover personal → **Buka Undangan** → detail → **Hadir/Tidak Hadir**.

## Penguncian browser

- GET (termasuk pratinjau link WhatsApp, crawler, prefetch, refresh cover) **tidak** mengaktifkan link. Hanya POST dari tombol
  "Buka Undangan".
- Aktivasi atomik di database (`UPDATE … WHERE active_session_id IS NULL` di dalam transaksi `IMMEDIATE`): jika dua browser
  bersamaan, hanya satu yang menang.
- Browser pemenang mendapat cookie HttpOnly `inv_<id-undangan>` (Secure di production, SameSite=Lax), satu cookie per undangan
  sehingga satu browser bisa membuka beberapa undangan. Database hanya menyimpan hash rahasia sesi.
- Browser lain melihat halaman gembok tanpa detail acara (detail tidak dikirim sama sekali). Ada tombol "Hubungi pengirim"
  (bila nomor bantuan diisi) atau "Minta reset akses"; keduanya hanya mencatat permintaan (filter "Minta bantuan" di dashboard).
- Sesi diperiksa ulang di server setiap kali detail dibaca, RSVP dikirim, dan foto diminta. Halaman lama yang masih terbuka
  tidak bisa menyimpan jawaban setelah sesi dicabut.
- **Reset akses**: sesi dicabut; URL, nama, RSVP tetap. **Ganti link**: sesi dicabut, URL lama mati, URL baru dibuat untuk
  penerima yang sama tanpa menambah pemakaian kuota.
- Halaman berbeda untuk link terkunci, link tidak berlaku, dan masa aktif berakhir (aktivasi & RSVP baru dihentikan).
- Halaman `/u/*` dikirim dengan `Cache-Control: private, no-store` dan `X-Robots-Tag: noindex`. Tidak memakai IP/fingerprint.

## Cara menguji

**Paket Potret vs Klasik**
- Masuk sebagai `rani.arga@contoh.test` → Acara Saya → unggah/ganti foto, klik foto untuk titik fokus, lihat crop laptop/tablet/HP.
- Masuk sebagai `laras.dimas@contoh.test` → tidak ada unggah foto; halaman tamu memakai desain tipografi + monogram.
- Sebagai penjual, ubah paket Rani & Arga ke Klasik di detail pesanan → halaman tamu langsung Klasik dan unggah foto ditolak server.

**Reset akses dengan dua browser** (mis. Chrome dan Edge, atau Chrome biasa + jendela Incognito)
1. Salin link tamu dari Daftar Tamu. Buka di Browser A → **Buka Undangan** → pilih Hadir.
2. Buka link yang sama di Browser B → muncul gembok. Tekan "Minta reset akses".
3. Di dashboard client, filter **Minta bantuan** → Lainnya → **Reset akses**.
4. Browser B → muat ulang → **Buka Undangan** → terbuka, jawaban Hadir tetap.
5. Browser A → muat ulang → sekarang gembok.

**Ganti link**: Lainnya → Ganti link → link lama menampilkan "Link undangan tidak berlaku"; kuota tidak bertambah.

## Google Maps

- Mode dasar (selalu aktif): tempel link dari Google Maps (Bagikan → Salin link). Diterima hanya `https://` dengan host
  `maps.app.goo.gl`, `goo.gl/maps`, `maps.google.com`, atau `google.com/maps` (termasuk `.co.id`). Tombol "Coba rute" tersedia.
- Mode peta interaktif (opsional): isi `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` di `.env.local`. Di Google Cloud Console aktifkan
  **Maps JavaScript API** dan **Places API**, batasi kunci dengan HTTP referrer domain Anda. Penggunaan API ini memerlukan
  akun billing Google Cloud; aplikasi ini tidak mengaktifkannya untuk Anda. Script peta hanya dimuat saat client menekan
  "Pilih titik di peta interaktif". Koordinat pin disimpan dan tombol "Buka Rute" tamu memakai titik tersebut.

## Variabel konfigurasi

| Variabel | Fungsi |
|---|---|
| `DATABASE_URL` | `file:data/undangan.db` (lokal) atau `libsql://....turso.io` (Turso) |
| `DATABASE_AUTH_TOKEN` | Token database Turso (rahasia, hanya di server) |
| `UPLOAD_DIR` | Folder foto privat lokal (default `./data/uploads`), tidak dipakai bila R2 aktif |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET` | Cloudflare R2 untuk foto (rahasia, hanya di server) |
| `APP_URL` | URL dasar untuk link tamu & link akses (default `http://localhost:3000`) |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | Opsional, kunci browser Google Maps |

Tidak ada secret yang dikirim ke frontend. Token undangan dan sesi tidak ditulis ke log aplikasi.

## Pengujian

```powershell
npm run lint
```

```powershell
npm run typecheck
```

```powershell
npm test
```

```powershell
npm run build
```

`tests/services.test.ts` menguji aturan sapaan, format rupiah/tanggal, validasi link Maps, idempotensi pesanan, kuota
(termasuk trigger database), batch atomik, aktivasi bersamaan (6 browser menekan "Buka Undangan" serentak, hanya 1 yang
menang), hapus tamu, reset, ganti link, kedaluwarsa, aturan foto per paket, dan hitungan pemakaian bulanan.

## Online gratis: Netlify + Turso + Cloudflare R2

Paket gratis ketiganya cukup untuk tahap awal. Biaya hanya domain (opsional). Lihat juga kartu
**"Pemakaian bulan ini"** di `/admin` untuk memantau perkiraan kuota.

> Perhatian: Vercel paket Hobby tidak boleh dipakai untuk usaha; karena itu panduan ini memakai Netlify.
> Netlify tidak punya disk permanen, jadi **database harus Turso dan foto harus R2** (aplikasi menolak menyimpan
> foto ke disk saat berjalan di Netlify).

### 1. Siapkan akun (dikerjakan sendiri)

1. **GitHub**: buat repository *private*, lalu unggah folder project ini (tanpa `node_modules`, `.next`, `data`,
   `.env.local`, `cadangan-supabase` — sudah diatur di `.gitignore`).
2. **Turso** (turso.tech): buat database. Pilih lokasi yang **dekat dengan server Netlify** (Netlify Functions
   default berada di AWS US East — pilih AWS US East untuk Turso agar halaman cepat). Catat **Database URL** dan buat **Auth Token**.
3. **Cloudflare R2**: aktifkan R2 (Cloudflare meminta kartu walau pemakaian < 10 GB gratis), buat bucket `covers`
   (biarkan **privat**), lalu buat **R2 API Token** berizin *Object Read & Write* khusus bucket itu.
   Catat Account ID, Access Key ID, Secret Access Key.
4. **Netlify**: daftar memakai akun GitHub.

### 2. Isi database Turso dari laptop

Isi `.env.local` (jangan dikirim ke siapa pun):

```
DATABASE_URL=libsql://nama-database-anda.turso.io
DATABASE_AUTH_TOKEN=token-dari-turso
```

Lalu buat tabel dan akun penjual pertama:

```powershell
npm run db:migrate
```

```powershell
npm run admin:create -- email-anda@domain.com "KataSandiKuat123" "Nama Anda"
```

Jangan jalankan `db:seed` ke Turso (itu data demo). Setelah selesai, kembalikan `.env.local` ke
`DATABASE_URL=file:data/undangan.db` bila ingin mencoba di laptop lagi.

### 3. Hubungkan Netlify

1. Netlify → **Add new project → Import from GitHub** → pilih repository. Pengaturan build dibaca dari `netlify.toml`.
2. **Project configuration → Environment variables**, isi:
   `DATABASE_URL`, `DATABASE_AUTH_TOKEN`, `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`,
   dan `APP_URL` (alamat situs, mis. `https://undangan-anda.netlify.app` — isi setelah alamatnya diketahui lalu deploy ulang).
3. Deploy. Setiap deploy menjalankan migration ke Turso lebih dulu (aman diulang), lalu build.
4. Buka `https://alamat-anda/masuk`, masuk dengan akun penjual dari langkah 2.

### 4. Pantau kuota

- Netlify → **Usage & billing** (kredit bulanan; situs berhenti sementara bila habis, terisi ulang tiap siklus).
- Cloudflare → **R2 → Overview**; Turso → database → **Usage**.
- Kartu **Pemakaian bulan ini** di `/admin`: jumlah undangan dibuka, RSVP, dan perkiraan kredit (status Aman / Waspada ≥70% / Kritis ≥90%).
- Hemat kredit: kumpulkan perubahan lalu deploy sekaligus; foto diambil langsung dari R2 lewat link bertanda tangan
  (berlaku 10 menit), jadi tidak membebani bandwidth Netlify.

## Aset & lisensi

- Ornamen (melati, daun zaitun, batik kawung, gembok, bingkai) adalah SVG orisinal di `src/components/ornaments.tsx`.
- Foto demo adalah ilustrasi yang dibuat dari SVG di `scripts/seed-demo.ts`.
- Font: Cormorant Garamond dan Plus Jakarta Sans via paket `@fontsource` (SIL Open Font License 1.1, boleh dipakai komersial),
  di-bundle lokal tanpa Google Fonts CDN.

## Belum termasuk (sesuai lingkup)

Payment gateway, pengiriman email/WhatsApp otomatis, domain. Deployment publik belum dilakukan — panduannya ada di
bagian **Online gratis**. Untuk produksi: wajib HTTPS (cookie memakai `Secure`; Netlify sudah HTTPS). Bila memakai
file SQLite di server sendiri (VPS), cadangkan folder `data/` secara berkala.
