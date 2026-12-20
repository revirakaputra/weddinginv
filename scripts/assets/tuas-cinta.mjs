// Sampul katalog tema Tuas Cinta: gambar mesin (public/themes/tuas-cinta/mesin.webp, dibuat dengan
// scripts/assets/tuas-cinta-mesin.mjs) di atas latar gading, dengan nama dan tanggal contoh.
// Pemakaian: node scripts/assets/tuas-cinta.mjs
import path from "node:path";
import sharp from "sharp";

const OUT = path.resolve("public/themes/tuas-cinta");
const machine = await sharp(path.join(OUT, "mesin.webp")).resize(660).png().toBuffer();
const lever = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="660" height="743">
  <defs><radialGradient id="k" cx="34%" cy="28%" r="70%"><stop offset="0" stop-color="#fff4ee"/><stop offset=".2" stop-color="#f0b29e"/><stop offset=".6" stop-color="#d98269"/><stop offset="1" stop-color="#b45f4b"/></radialGradient>
  <linearGradient id="r" x1="0" x2="1"><stop offset="0" stop-color="#8e9194"/><stop offset=".4" stop-color="#f4f5f6"/><stop offset="1" stop-color="#8a8d90"/></linearGradient></defs>
  <rect x="597" y="262" width="18" height="185" rx="9" fill="url(#r)"/>
  <circle cx="606" cy="261" r="36" fill="url(#k)"/>
</svg>`);
const bg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350">
  <defs><radialGradient id="bg" cx="50%" cy="35%" r="80%"><stop offset="0" stop-color="#fffdf8"/><stop offset=".55" stop-color="#f7f0e3"/><stop offset="1" stop-color="#efe6d6"/></radialGradient></defs>
  <rect width="1080" height="1350" fill="url(#bg)"/>
  <text x="540" y="140" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="26" letter-spacing="8" fill="#5a6157">UNDANGAN PERNIKAHAN</text>
  <text x="540" y="240" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="92" fill="#2f3a33">Rani &amp; Arga</text>
  <text x="540" y="1150" text-anchor="middle" font-family="Georgia, serif" font-size="56" letter-spacing="4" fill="#2f3a33">27 · 07 · 2029</text>
</svg>`);
await sharp(bg).composite([{ input: machine, left: 210, top: 300 }, { input: lever, left: 210, top: 300 }]).webp({ quality: 84 }).toFile(path.join(OUT, "sampul.webp"));
console.log("OK");
