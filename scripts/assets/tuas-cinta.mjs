// Sampul katalog tema Tuas Cinta: bagian-bagian mesin (scripts/assets/tuas-cinta-bagian.mjs) disusun di atas latar putih,
// dengan nama dan tanggal contoh. Pemakaian: node scripts/assets/tuas-cinta.mjs
import path from "node:path";
import sharp from "sharp";

const DIR = path.resolve("public/themes/tuas-cinta");
const S = 0.72; // skala kanvas 870 x 1066 ke sampul
const put = async (file, x, y, w) => ({ input: await sharp(path.join(DIR, file)).resize(Math.round(w * S)).png().toBuffer(), left: Math.round(OX + x * S), top: Math.round(OY + y * S) });
const OX = (1080 - 870 * S) / 2, OY = 290;
const heart = await sharp(path.join(DIR, "hati.webp")).resize(Math.round(84 * S)).png().toBuffer();
const parts = [
  await put("batang.webp", 790.5, 165, 39),
  await put("bola.webp", 751.5, 0, 117),
  await put("badan.webp", 0, 105, 745),
  await put("dudukan.webp", 735, 660, 130),
  ...[164, 378, 589].map((c) => ({ input: heart, left: Math.round(OX + (c - 42) * S), top: Math.round(OY + 487 * S) })),
];
const bg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350">
  <rect width="1080" height="1350" fill="#ffffff"/>
  <text x="540" y="130" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="26" letter-spacing="8" fill="#5a6157">UNDANGAN PERNIKAHAN</text>
  <text x="540" y="230" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="92" fill="#2f3a33">Rani &amp; Arga</text>
  <text x="540" y="1150" text-anchor="middle" font-family="Georgia, serif" font-size="56" letter-spacing="4" fill="#2f3a33">27 · 07 · 2029</text>
</svg>`);
await sharp(bg).composite(parts).webp({ quality: 84 }).toFile(path.join(DIR, "sampul.webp"));
console.log("OK");
