// Sampul katalog tema Tuas Cinta (orisinal, dari SVG). Pemakaian: node scripts/assets/tuas-cinta.mjs
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const OUT = path.resolve("public/themes/tuas-cinta");
fs.mkdirSync(OUT, { recursive: true });
const dots = Array.from({ length: 15 }, (_, i) => {
  const a = Math.PI + (i / 14) * Math.PI;
  return `<circle cx="${540 + Math.cos(a) * 205}" cy="${520 + Math.sin(a) * 175}" r="9" fill="#fff3c9"/>`;
}).join("");
const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
  <defs>
    <radialGradient id="bg" cx="50%" cy="35%" r="80%"><stop offset="0" stop-color="#fffdf8"/><stop offset=".55" stop-color="#f7f0e3"/><stop offset="1" stop-color="#efe6d6"/></radialGradient>
    <linearGradient id="cab" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9bb8a1"/><stop offset="1" stop-color="#6f9079"/></linearGradient>
    <linearGradient id="crown" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9c3ad"/><stop offset="1" stop-color="#86a68f"/></linearGradient>
    <linearGradient id="win" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f9f1df"/><stop offset="1" stop-color="#e7d6b2"/></linearGradient>
    <radialGradient id="brass" cx="38%" cy="32%" r="70%"><stop offset="0" stop-color="#f3d791"/><stop offset="1" stop-color="#a9802f"/></radialGradient>
    <radialGradient id="knob" cx="36%" cy="30%" r="70%"><stop offset="0" stop-color="#e7a36f"/><stop offset="1" stop-color="#b4572f"/></radialGradient>
    <filter id="sh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="20" stdDeviation="20" flood-color="#3c4637" flood-opacity=".3"/></filter>
  </defs>
  <rect width="1080" height="1350" fill="url(#bg)"/>
  <text x="540" y="140" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="26" letter-spacing="8" fill="#5a6157">UNDANGAN PERNIKAHAN</text>
  <text x="540" y="240" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="92" fill="#2f3a33">Rani &amp; Arga</text>
  <g filter="url(#sh)">
    <path d="M335 520 A205 175 0 0 1 745 520 L745 560 L335 560 Z" fill="url(#crown)"/>
    <rect x="300" y="540" width="480" height="560" rx="34" fill="url(#cab)"/>
  </g>
  ${dots}
  <path d="M395 530 A145 120 0 0 1 685 530 L685 548 L395 548 Z" fill="#fffaf0"/>
  <text x="540" y="520" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="30" fill="#44604f">Simpan Tanggalnya</text>
  <rect x="338" y="585" width="404" height="180" rx="18" fill="url(#win)" stroke="#c49a4a" stroke-width="12"/>
  <rect x="356" y="600" width="116" height="150" rx="10" fill="#fff"/>
  <rect x="482" y="600" width="116" height="150" rx="10" fill="#fff"/>
  <rect x="608" y="600" width="116" height="150" rx="10" fill="#fff"/>
  <text x="414" y="700" text-anchor="middle" font-family="Georgia, serif" font-size="74" font-weight="600" fill="#2f3a33">R</text>
  <text x="540" y="700" text-anchor="middle" font-family="Georgia, serif" font-size="74" font-weight="600" fill="#2f3a33">&amp;</text>
  <text x="666" y="700" text-anchor="middle" font-family="Georgia, serif" font-size="74" font-weight="600" fill="#2f3a33">A</text>
  <circle cx="400" cy="845" r="27" fill="url(#brass)"/><circle cx="540" cy="845" r="27" fill="url(#brass)"/><circle cx="680" cy="845" r="27" fill="url(#brass)"/>
  <path d="M370 935 h340 a20 20 0 0 1 20 20 v40 a60 60 0 0 1 -60 60 h-260 a60 60 0 0 1 -60 -60 v-40 a20 20 0 0 1 20 -20 z" fill="#5f7f6a"/>
  <rect x="430" y="975" width="220" height="30" rx="14" fill="#2f3a33"/>
  <rect x="808" y="560" width="16" height="200" rx="8" fill="#d9dadb"/>
  <rect x="790" y="740" width="58" height="90" rx="18" fill="#c49a4a"/>
  <circle cx="816" cy="555" r="34" fill="url(#knob)"/>
  <text x="540" y="1200" text-anchor="middle" font-family="Georgia, serif" font-size="56" letter-spacing="4" fill="#2f3a33">27 · 07 · 2029</text>
</svg>`;
await sharp(Buffer.from(svg)).webp({ quality: 84 }).toFile(path.join(OUT, "sampul.webp"));
console.log("OK");
