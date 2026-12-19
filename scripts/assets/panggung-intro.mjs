// Klip katalog 5 detik untuk Panggung Cat Air: tirai tengah naik, tirai kiri-kanan bergeser keluar, lalu melebur kembali ke awal.
// Dibuat dari aset di public/themes/panggung-cat-air (jalankan panggung-cat-air.mjs dulu). Perlu ffmpeg.
// Pemakaian: node scripts/assets/panggung-intro.mjs
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";

const DIR = path.resolve("public/themes/panggung-cat-air");
const FPS = 24, SECONDS = 5, FADE = 8, W = 480, H = 600;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "panggung-intro-"));
const img = (n) => path.join(DIR, `${n}.webp`);
const rs = (n, w, flop = false) => { const s = sharp(img(n)).resize(Math.round(w)); return (flop ? s.flop() : s).toBuffer(); };

// Panggung terbuka (tanpa tirai), potongan 4:5 dari kotak 9:16.
const sceneW = W, sceneH = Math.round(W * 16 / 9), top = sceneH - H - Math.round(sceneH * 0.04);
const shrubH = sceneH * 0.42, shrubW = shrubH * 0.2, shrubTop = sceneH * (1 - 0.186) - shrubH;
const scene = await sharp(img("gapura")).resize(sceneW, sceneH, { fit: "fill" })
  .composite([
    { input: await sharp(img("cemara")).resize(Math.round(shrubW), Math.round(shrubH), { fit: "fill" }).toBuffer(), left: Math.round(sceneW * 0.185), top: Math.round(shrubTop) },
    { input: await sharp(img("cemara")).resize(Math.round(shrubW), Math.round(shrubH), { fit: "fill" }).flop().toBuffer(), left: Math.round(sceneW * (1 - 0.185) - shrubW), top: Math.round(shrubTop) },
    { input: await rs("kain", W * 0.82), left: Math.round(W * 0.09), top: Math.round(sceneH * 0.69) },
    { input: await rs("merpati", W * 0.26), left: Math.round(W * 0.02), top: Math.round(sceneH * 0.66) },
    { input: await rs("merpati", W * 0.26, true), left: Math.round(W * 0.72), top: Math.round(sceneH * 0.66) },
  ]).png().toBuffer();
const base = await sharp(scene).extract({ left: 0, top, width: W, height: H }).png().toBuffer();
const valance = await rs("lambrekin", W);
const fullH = Math.round(W * 1600 / 900);
const curtain = await sharp(img("tirai")).resize(W, fullH).extract({ left: 0, top: fullH - (H + 40), width: W, height: H + 40 }).png().toBuffer();

const sideW = Math.round(W * 0.42);
const sideL = await sharp(img("tirai-samping")).resize(sideW, H, { fit: "fill" }).png().toBuffer();
const sideR = await sharp(sideL).flop().png().toBuffer();
// Geser tirai samping (0 = tertutup, 1 = keluar layar), mirip animasi pg-side-l/-r.
function slide(t) {
  if (t < 0.5) return 0;
  const x = Math.min(1, (t - 0.5) / 1.6);
  return x < 0.12 ? -0.02 * (x / 0.12) : -0.02 + 0.62 * ease((x - 0.12) / 0.88); // berhenti di tepi (60%), seperti di halaman
}
const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
// Posisi tirai (0 = tertutup, 1 = terangkat penuh) pada detik t, mirip animasi pg-lift.
function lift(t) {
  if (t < 0.65) return 0;
  const x = Math.min(1, (t - 0.65) / 2);
  return x < 0.14 ? -0.015 * (x / 0.14) : -0.015 + 1.055 * ease((x - 0.14) / 0.86);
}
const total = FPS * SECONDS;
let first;
for (let i = 0; i < total; i++) {
  const t = i / FPS, ct = Math.round(-lift(t) * (H + 40)) - 20; // baris atas tirai (negatif = di atas bingkai)
  const layers = [], visible = Math.min(H + 40 + ct, H);
  if (visible > 0) {
    const part = await sharp(curtain).extract({ left: 0, top: -ct, width: W, height: visible }).toBuffer();
    layers.push({ input: part, left: 0, top: 0 });
  }
  const dx = Math.max(0, Math.round(slide(t) * sideW)), show = sideW - dx;
  if (show > 0) {
    layers.push({ input: await sharp(sideL).extract({ left: Math.min(dx, sideW - 1), top: 0, width: Math.max(1, show), height: H }).toBuffer(), left: 0, top: 0 });
    layers.push({ input: await sharp(sideR).extract({ left: 0, top: 0, width: Math.max(1, show), height: H }).toBuffer(), left: W - show, top: 0 });
  }
  layers.push({ input: valance, left: 0, top: 0 });
  let frame = await sharp(base).composite(layers).png().toBuffer();
  if (i === 0) first = frame;
  const k = i - (total - FADE); // Bingkai terakhir melebur ke bingkai pertama supaya pengulangan halus.
  if (k >= 0) frame = await sharp(frame).composite([{ input: await sharp(first).ensureAlpha((k + 1) / (FADE + 1)).png().toBuffer() }]).png().toBuffer();
  fs.writeFileSync(path.join(tmp, `f${String(i).padStart(4, "0")}.png`), frame);
}
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", path.join(tmp, "f%04d.png"),
  "-c:v", "libx264", "-profile:v", "high", "-pix_fmt", "yuv420p", "-crf", "26", "-movflags", "+faststart", path.join(DIR, "intro.mp4")]);
fs.rmSync(tmp, { recursive: true, force: true });
console.log("intro.mp4", Math.round(fs.statSync(path.join(DIR, "intro.mp4")).size / 1024), "KB");
