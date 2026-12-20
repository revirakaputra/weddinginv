// Menggambar aset tema Bilik Foto (orisinal, dari SVG di file ini).
// Pemakaian: node scripts/assets/bilik-foto.mjs  -> public/themes/bilik-foto/contoh.webp + sampul.webp
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const OUT = path.resolve("public/themes/bilik-foto");
fs.mkdirSync(OUT, { recursive: true });

// Foto contoh: ilustrasi sepasang kekasih berpelukan (bukan foto orang sungguhan).
const couple = `
<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1250" viewBox="0 0 1000 1250">
  <defs>
    <radialGradient id="bg" cx="55%" cy="35%" r="80%"><stop offset="0" stop-color="#d9d4cc"/><stop offset=".6" stop-color="#9c958c"/><stop offset="1" stop-color="#5d5852"/></radialGradient>
    <linearGradient id="skinA" x1="0" x2="1"><stop offset="0" stop-color="#e3c7ad"/><stop offset="1" stop-color="#c9a585"/></linearGradient>
    <linearGradient id="skinB" x1="1" x2="0"><stop offset="0" stop-color="#d8b493"/><stop offset="1" stop-color="#b98f6c"/></linearGradient>
    <linearGradient id="suit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b2a2c"/><stop offset="1" stop-color="#121113"/></linearGradient>
    <linearGradient id="dress" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#faf7f1"/><stop offset="1" stop-color="#d9d2c6"/></linearGradient>
    <filter id="soft"><feGaussianBlur stdDeviation="2"/></filter>
    <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 .18 0"/></filter>
  </defs>
  <rect width="1000" height="1250" fill="url(#bg)"/>
  <!-- dia (kiri): rambut panjang, gaun putih -->
  <path d="M120 1250 C130 1020 230 900 380 860 C470 840 520 880 560 960 L600 1250 Z" fill="url(#dress)"/>
  <path d="M250 470 C230 330 320 230 430 235 C540 240 600 330 590 450 C585 560 560 690 600 820 C520 870 380 880 290 830 C300 720 270 600 250 470 Z" fill="#3a2a22"/>
  <ellipse cx="425" cy="470" rx="118" ry="150" fill="url(#skinA)" transform="rotate(12 425 470)"/>
  <path d="M330 330 C380 270 470 260 540 300 C520 380 440 400 330 420 Z" fill="#3a2a22"/>
  <path d="M368 650 C380 720 400 760 420 800 L470 800 C470 740 470 700 478 640 Z" fill="url(#skinA)"/>
  <path d="M395 520 q22 12 44 0" stroke="#7a4f3c" stroke-width="7" fill="none" stroke-linecap="round"/>
  <path d="M386 452 q20 -8 40 0 M462 466 q18 -6 34 4" stroke="#3a2a22" stroke-width="6" fill="none" stroke-linecap="round"/>
  <!-- dia (kanan): jas gelap, rambut pendek, mencium kening -->
  <path d="M520 1250 C520 1030 560 900 680 850 C780 810 880 860 920 980 L960 1250 Z" fill="url(#suit)"/>
  <path d="M640 860 L700 980 L760 860 Z" fill="#f4f1ec"/>
  <path d="M686 900 l14 40 l14 -40 l-14 12 Z" fill="#141315"/>
  <path d="M600 640 C604 720 620 800 650 860 L740 860 C712 800 700 730 700 640 Z" fill="url(#skinB)"/>
  <ellipse cx="660" cy="520" rx="128" ry="160" fill="url(#skinB)" transform="rotate(-14 660 520)"/>
  <path d="M540 470 C540 360 620 320 700 330 C790 340 820 420 800 500 C770 450 720 430 660 440 C610 450 570 470 540 470 Z" fill="#231b18"/>
  <path d="M560 540 q16 -10 34 -2" stroke="#231b18" stroke-width="7" fill="none" stroke-linecap="round"/>
  <path d="M556 600 q14 8 28 2" stroke="#7a4f3c" stroke-width="6" fill="none" stroke-linecap="round"/>
  <!-- tangan yang merangkul -->
  <path d="M600 1000 C560 960 500 950 440 980 C470 1010 540 1030 600 1040 Z" fill="url(#skinB)"/>
  <rect width="1000" height="1250" filter="url(#grain)"/>
</svg>`;

const contoh = await sharp(Buffer.from(couple)).resize(800).webp({ quality: 82 }).toBuffer();
fs.writeFileSync(path.join(OUT, "contoh.webp"), contoh);

// Sampul katalog 4:5: latar anggur, mesin bilik foto, strip hitam-putih, nama.
const b64 = (await sharp(contoh).grayscale().jpeg({ quality: 80 }).toBuffer()).toString("base64");
const frame = (y, sx, ox, oy) =>
  `<svg x="452" y="${y}" width="176" height="141" viewBox="${ox} ${oy} ${800 / sx} ${640 / sx}" preserveAspectRatio="xMidYMid slice"><image href="data:image/jpeg;base64,${b64}" width="800" height="1000"/></svg>`;
const cover = `
<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
  <defs>
    <radialGradient id="w" cx="50%" cy="38%" r="75%"><stop offset="0" stop-color="#6b1522"/><stop offset=".5" stop-color="#44101a"/><stop offset="1" stop-color="#22050a"/></radialGradient>
    <linearGradient id="m" x1="0" x2="1"><stop offset="0" stop-color="#77797d"/><stop offset=".18" stop-color="#d8d9db"/><stop offset=".38" stop-color="#9fa1a5"/><stop offset=".55" stop-color="#ecedEd"/><stop offset=".74" stop-color="#a4a6aa"/><stop offset="1" stop-color="#8a8c90"/></linearGradient>
    <linearGradient id="bay" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c0b0b"/><stop offset="1" stop-color="#312d2a"/></linearGradient>
    <filter id="sh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="24" stdDeviation="24" flood-opacity=".6"/></filter>
  </defs>
  <rect width="1080" height="1350" fill="url(#w)"/>
  <text x="540" y="150" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="26" letter-spacing="8" fill="#f4ece0" opacity=".85">UNDANGAN PERNIKAHAN</text>
  <text x="540" y="255" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="96" fill="#f4ece0">Rani &amp; Arga</text>
  <g filter="url(#sh)"><rect x="350" y="330" width="380" height="646" rx="30" fill="url(#m)"/></g>
  <rect x="422" y="352" width="96" height="50" rx="8" fill="#f2f0ea" stroke="#6f7175" stroke-width="4"/>
  <circle cx="584" cy="377" r="28" fill="#05070a" stroke="#6c6e72" stroke-width="8"/>
  <circle cx="648" cy="377" r="9" fill="#5a1219"/>
  <rect x="396" y="466" width="288" height="466" rx="12" fill="url(#bay)"/>
  <rect x="448" y="478" width="184" height="7" rx="3" fill="#000"/>
  <rect x="444" y="486" width="192" height="446" fill="#f7f4ef"/>
  ${frame(498, 1, 0, 230)}
  ${frame(652, 1.5, 40, 260)}
  ${frame(806, 1.5, 260, 260)}
  <text x="540" y="1065" text-anchor="middle" font-family="Georgia, serif" font-size="64" letter-spacing="4" fill="#f4ece0">27 · 07 · 2029</text>
  <rect x="380" y="1130" width="320" height="64" fill="none" stroke="#f4ece0" stroke-opacity=".75" stroke-width="2"/>
  <text x="540" y="1171" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="20" letter-spacing="7" fill="#f4ece0">BUKA UNDANGAN</text>
</svg>`;
await sharp(Buffer.from(cover)).webp({ quality: 84 }).toFile(path.join(OUT, "sampul.webp"));
console.log("OK", fs.readdirSync(OUT));
