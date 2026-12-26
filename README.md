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
- **SQLite**: di laptop file SQLite lokal lewat libSQL (`@libsql/client`), saat online **Cloudflare D1** (SQLite milik Cloudflare).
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
- Online: database D1 dan foto R2 lewat binding di `wrangler.jsonc` (lihat bagian **Online**).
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
| `DATABASE_URL` | `file:data/undangan.db` (lokal). Di Cloudflare tidak dipakai: database memakai binding D1 `DB` |
| `DATABASE_AUTH_TOKEN` | Hanya bila memakai Turso di luar Cloudflare |
| `UPLOAD_DIR` | Folder foto privat lokal (default `./data/uploads`), tidak dipakai bila R2 aktif |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET` | Opsional: R2 lewat API S3 bila tidak berjalan di Workers (di Workers dipakai binding `FOTO`) |
| `SMTP_USER`, `SMTP_PASS` | Gmail + App Password untuk email |
| `CRON_SECRET` | Rahasia untuk Cron Trigger design studio |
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

## Online: Cloudflare Workers + D1 + R2

Aplikasi berjalan di **Cloudflare Workers** lewat adapter OpenNext (`@opennextjs/cloudflare`). Deploy bisa sesering
apa pun. Database memakai **D1** (SQLite milik Cloudflare) lewat binding `DB`. Foto & musik disimpan di **R2**
lewat binding `FOTO` (bucket `weddinginv-uploads`), dan foto dikecilkan dengan binding **Images**. Design studio
harian berjalan lewat **Cron Trigger** pukul 09.00 WIB. Semua pengaturan ada di `wrangler.jsonc`.
Di laptop aplikasi tetap memakai file SQLite lokal (`npm run dev`), dengan SQL dan migration yang sama.

> Paket gratis Workers memberi 10 ms CPU per permintaan. Bila halaman sering gagal dengan error 1102,
> pindah ke paket Workers Paid (5 dolar per bulan), yang memberi hingga 30 detik CPU.
>
> D1 tidak punya transaksi seperti SQLite biasa: perintah dalam satu "transaksi" dijalankan berurutan.
> Batasan penting tetap dijaga database (trigger kuota link, indeks unik, UPDATE bersyarat), tetapi bila
> sebuah proses gagal di tengah jalan, perubahan yang sudah tersimpan tidak dibatalkan otomatis.

### 1. Siapkan Cloudflare (sekali, dari laptop)

1. Buat akun Cloudflare, lalu di **R2** buat bucket `weddinginv-uploads` (sudah dibuat).
2. Masuk ke Cloudflare dari laptop: `npx wrangler login`.
3. Buat database D1: `npx wrangler d1 create weddinginv-db`, lalu salin `database_id` yang muncul ke
   `wrangler.jsonc` (sudah diisi untuk database `weddinginv-db` yang dibuat 19 Desember 2026).
4. Buat tabel: `npm run cf:migrate` (menjalankan semua file di `db/migrations` ke D1). Ulangi setiap ada
   migration baru, **sebelum** deploy kode yang membutuhkannya.
5. Buat akun penjual pertama: `node scripts/admin-sql.mjs email@domain.com "KataSandiKuat" "Nama"`, lalu
   `npx wrangler d1 execute DB --remote --file=admin.sql`, lalu hapus file `admin.sql`.
6. **Gmail**: aktifkan verifikasi 2 langkah, lalu buat **App Password** untuk `SMTP_PASS`.

### 2. Hubungkan repository

1. Cloudflare → **Workers & Pages → Create → Import a repository** → pilih repository ini.
2. **Build command**: `npm run cf:build`. **Deploy command**: `npx opennextjs-cloudflare deploy`.
3. **Variables and Secrets**: `APP_URL`, `MIDTRANS_SERVER_KEY`, `MIDTRANS_IS_PRODUCTION`, `SMTP_USER`, `SMTP_PASS`,
   `EMAIL_FROM_NAME` (opsional), `CRON_SECRET` (teks acak panjang), `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`,
   `OPENAI_API_KEY` dan `DESIGN_STUDIO_MODEL` (opsional). `DATABASE_URL`, `DATABASE_AUTH_TOKEN` dan `R2_*` tidak perlu.
4. Setelah alamat situs diketahui, isi `APP_URL`, deploy ulang, lalu ubah **Payment Notification URL** Midtrans
   ke `<APP_URL>/api/midtrans`.

Di Windows, bila PowerShell menolak `npx`/`npm` ("running scripts is disabled"), pakai `npx.cmd` dan `npm.cmd`.

Coba versi Workers di laptop sebelum deploy: `npx wrangler d1 migrations apply DB --local`, lalu `npm run cf:preview`.

### 3. Catatan

- Email Gmail di Workers dikirim lewat socket TCP bawaan Workers (port 465). Port 25 diblokir Cloudflare.
- Data lama di database sebelumnya tidak ikut pindah otomatis ke D1.

## Aset & lisensi

- Ornamen (melati, daun zaitun, batik kawung, gembok, bingkai) adalah SVG orisinal di `src/components/ornaments.tsx`.
- Foto demo adalah ilustrasi yang dibuat dari SVG di `scripts/seed-demo.ts`.
- Font: Cormorant Garamond dan Plus Jakarta Sans via paket `@fontsource` (SIL Open Font License 1.1, boleh dipakai komersial),
  di-bundle lokal tanpa Google Fonts CDN.
- Tema Kabut Pagi: font Italiana dan Figtree di `public/themes/kabut-pagi/` (SIL Open Font License 1.1, teks lisensi
  ada di folder yang sama).
- Tema Sepucuk Surat (6 warna): font Della Respira dan Jost di `public/themes/sepucuk-surat/` (SIL Open Font License 1.1,
  teks lisensi di folder yang sama). Amplop, segel, kertas, hiasan melati, dan burung layang-layang dibuat sendiri.
- Tema Jalan Berdua: font Rouge Script, Oranienbaum, Goudy Bookletter 1911, dan Gupter di `public/themes/jalan-berdua/`
  (SIL Open Font License 1.1, teks lisensi di folder yang sama). Lukisan, mobil, dan data goresan huruf dibuat sendiri.
- Musik bawaan `public/audio/default.mp3`: asal dan lisensinya belum tercatat. Ganti dengan lagu berlisensi komersial
  yang jelas sebelum undangan dijual.

## Belum termasuk (sesuai lingkup)

Payment gateway, pengiriman email/WhatsApp otomatis, domain. Deployment publik belum dilakukan — panduannya ada di
bagian **Online**. Untuk produksi: wajib HTTPS (cookie memakai `Secure`; Cloudflare sudah HTTPS). Bila memakai
file SQLite di server sendiri (VPS), cadangkan folder `data/` secara berkala.
