// Sampul katalog tema Kamera Instan (orisinal, dari SVG). Butuh public/themes/bilik-foto/contoh.webp
// (buat dulu dengan scripts/assets/bilik-foto.mjs). Pemakaian: node scripts/assets/kamera-instan.mjs
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const OUT = path.resolve("public/themes/kamera-instan");
fs.mkdirSync(OUT, { recursive: true });
const photo = (await sharp("public/themes/bilik-foto/contoh.webp").resize(520, 520, { position: "top" }).modulate({ saturation: 0.25 }).jpeg({ quality: 80 }).toBuffer()).toString("base64");
const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
  <defs>
    <radialGradient id="w" cx="50%" cy="38%" r="75%"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#ffffff"/><stop offset="1" stop-color="#f5f5f7"/></radialGradient>
    <linearGradient id="body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbfbfd"/><stop offset="1" stop-color="#e8e8ed"/></linearGradient>
    <linearGradient id="base" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e3e3e8"/><stop offset="1" stop-color="#c7c7cc"/></linearGradient>
    <radialGradient id="glass" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#3a4352"/><stop offset="1" stop-color="#0b0d12"/></radialGradient>
    <filter id="sh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="22" stdDeviation="22" flood-color="#000" flood-opacity=".18"/></filter>
  </defs>
  <rect width="1080" height="1350" fill="url(#w)"/>
  <text x="540" y="140" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="26" letter-spacing="8" fill="#6e6e73">UNDANGAN PERNIKAHAN</text>
  <text x="540" y="240" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-weight="700" font-size="84" letter-spacing="-2" fill="#1d1d1f">Rani &amp; Arga</text>
  <g filter="url(#sh)">
    <rect x="300" y="300" width="480" height="270" rx="34" fill="url(#body)"/>
    <rect x="292" y="560" width="496" height="125" rx="22" fill="url(#base)"/>
  </g>
  <rect x="338" y="338" width="82" height="120" rx="11" fill="#ffffff" stroke="#e5e5ea" stroke-width="3"/>
  <circle cx="540" cy="420" r="100" fill="#1d191a" stroke="#2b2526" stroke-width="14"/>
  <circle cx="540" cy="420" r="70" fill="none" stroke="#e9e7e6" stroke-width="4"/>
  <circle cx="540" cy="420" r="46" fill="url(#glass)" stroke="#8f8a89" stroke-width="5"/>
  <circle cx="525" cy="405" r="7" fill="#fff" opacity=".7"/>
  <rect x="660" y="343" width="82" height="72" rx="14" fill="#2b2324"/>
  <rect x="673" y="355" width="56" height="48" rx="6" fill="#6b737c"/>
  <circle cx="378" cy="512" r="26" fill="#1d1d1f" stroke="#f5f5f7" stroke-width="7"/>
  <rect x="362" y="598" width="356" height="11" rx="5" fill="#120e0e"/>
  <g filter="url(#sh)"><rect x="362" y="606" width="356" height="434" rx="8" fill="#ffffff"/></g>
  <svg x="385" y="629" width="310" height="310" viewBox="0 0 520 520"><image href="data:image/jpeg;base64,${photo}" width="520" height="520"/></svg>
  <text x="540" y="1000" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-weight="700" font-size="36" fill="#1d1d1f">Rani &amp; Arga</text>
  <text x="540" y="1110" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-weight="600" font-size="54" fill="#1d1d1f">27 · 07 · 2029</text>
  <rect x="370" y="1160" width="340" height="66" rx="33" fill="#1d1d1f"/>
  <text x="540" y="1202" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="24" letter-spacing="1" fill="#ffffff">Buka Undangan</text>
</svg>`;
await sharp(Buffer.from(svg)).webp({ quality: 84 }).toFile(path.join(OUT, "sampul.webp"));
console.log("OK");
