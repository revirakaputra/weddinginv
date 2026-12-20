// Memotong bagian-bagian mesin Tuas Cinta dari lembar aset pemilik toko (latar putih):
// badan mesin, batang tuas, bola tuas, dudukan tuas, gulungan, tombol, dan bingkai celah.
// Latar putih dibuat transparan dengan isian banjir dari tepi (sorotan putih di dalam benda tetap utuh).
// Hati di tiga gulungan badan mesin dihapus (gulungan digambar ulang supaya bisa berputar) dan satu hati disimpan
// sebagai gambar terpisah untuk simbol gulungan.
// Pemakaian: node scripts/assets/tuas-cinta-bagian.mjs <lembar.png> public/themes/tuas-cinta
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const [src, outDir] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const { data, info } = await sharp(src).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const W = info.width, H = info.height, C = info.channels;
const white = (k) => { const i = k * C; const mn = Math.min(data[i], data[i + 1], data[i + 2]), mx = Math.max(data[i], data[i + 1], data[i + 2]); return mn > 232 && mx - mn < 18; };
const bg = new Uint8Array(W * H);
const st = [];
for (let x = 0; x < W; x++) st.push(x, (H - 1) * W + x);
for (let y = 0; y < H; y++) st.push(y * W, y * W + W - 1);
while (st.length) {
  const k = st.pop();
  if (bg[k] || !white(k)) continue;
  bg[k] = 1;
  const x = k % W;
  if (x > 0) st.push(k - 1);
  if (x < W - 1) st.push(k + 1);
  if (k >= W) st.push(k - W);
  if (k < W * (H - 1)) st.push(k + W);
}
// Komponen terhubung dari piksel bukan latar.
const lab = new Int32Array(W * H).fill(-1);
const boxes = [];
for (let k0 = 0; k0 < W * H; k0++) {
  if (bg[k0] || lab[k0] >= 0) continue;
  const id = boxes.length;
  const b = { x0: W, y0: H, x1: 0, y1: 0, n: 0 };
  const q = [k0];
  lab[k0] = id;
  while (q.length) {
    const k = q.pop();
    const x = k % W, y = (k - x) / W;
    b.n++; if (x < b.x0) b.x0 = x; if (x > b.x1) b.x1 = x; if (y < b.y0) b.y0 = y; if (y > b.y1) b.y1 = y;
    for (const m of [x > 0 ? k - 1 : -1, x < W - 1 ? k + 1 : -1, y > 0 ? k - W : -1, y < H - 1 ? k + W : -1]) {
      if (m >= 0 && !bg[m] && lab[m] < 0) { lab[m] = id; q.push(m); }
    }
  }
  boxes.push(b);
}
const big = boxes.map((b, id) => ({ ...b, id })).filter((b) => b.n > 400).sort((a, b) => a.y0 - b.y0 || a.x0 - b.x0);
const alphaSoft = await sharp(Buffer.from(bg.map((v) => (v ? 0 : 255))), { raw: { width: W, height: H, channels: 1 } }).blur(0.8).extractChannel(0).raw().toBuffer();
const NAMES = ["badan", "batang", "bola", "dudukan", null, null, null, "tombol", null, null, null];
const out = [];
for (const b of big) {
  const w = b.x1 - b.x0 + 1, h = b.y1 - b.y0 + 1;
  const rgba = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = (b.y0 + y) * W + b.x0 + x, o = (y * w + x) * 4;
    rgba[o] = data[k * C]; rgba[o + 1] = data[k * C + 1]; rgba[o + 2] = data[k * C + 2];
    rgba[o + 3] = lab[k] === b.id ? Math.min(255, alphaSoft[k] + 0) : 0;
  }
  const name = NAMES[out.length];
  out.push({ name, x: b.x0, y: b.y0, w, h });
  if (!name) continue;
  if (name === "badan") await badan(rgba, w, h);
  else await sharp(rgba, { raw: { width: w, height: h, channels: 4 } }).webp({ quality: 90, alphaQuality: 95 }).toFile(path.join(outDir, `${name}.webp`));
}
console.log(JSON.stringify(out));

// Badan: hapus hati di tiap gulungan (isi baris demi baris dengan gradasi dari kiri ke kanan), simpan hati pertama.
async function badan(rgba, w, h) {
  const at = (x, y) => (y * w + x) * 4;
  const centers = [164, 378, 589];
  const Y0 = 376, Y1 = 472, HALF = 50;
  // simpan hati gulungan pertama sebagai gambar: hijau tua dengan alfa dari gelapnya piksel
  const hw = HALF * 2, hh = Y1 - Y0;
  const heart = Buffer.alloc(hw * hh * 4);
  for (let y = 0; y < hh; y++) {
    const l = at(centers[0] - HALF - 3, Y0 + y), r = at(centers[0] + HALF + 3, Y0 + y);
    for (let x = 0; x < hw; x++) {
      const t = x / (hw - 1), i = at(centers[0] - HALF + x, Y0 + y), o = (y * hw + x) * 4;
      const bgL = (rgba[l + 1] * (1 - t) + rgba[r + 1] * t);
      const a = Math.max(0, Math.min(1, (bgL - rgba[i + 1]) / (bgL - 70)));
      heart[o] = 47; heart[o + 1] = 66; heart[o + 2] = 53; heart[o + 3] = Math.round(a * 255);
    }
  }
  await sharp(heart, { raw: { width: hw, height: hh, channels: 4 } }).webp({ quality: 92, alphaQuality: 100 }).toFile(path.join(outDir, "hati.webp"));
  for (const c of centers) for (let y = Y0; y < Y1; y++) {
    const l = at(c - HALF - 3, y), r = at(c + HALF + 3, y);
    for (let x = c - HALF; x <= c + HALF; x++) {
      const t = (x - (c - HALF)) / (2 * HALF), i = at(x, y);
      for (let ch = 0; ch < 3; ch++) rgba[i + ch] = Math.round(rgba[l + ch] * (1 - t) + rgba[r + ch] * t);
    }
  }
  await sharp(rgba, { raw: { width: w, height: h, channels: 4 } }).webp({ quality: 90, alphaQuality: 95 }).toFile(path.join(outDir, "badan.webp"));
  await sharp(rgba, { raw: { width: w, height: h, channels: 4 } }).resize(372).flatten({ background: "#ffffff" }).png().toFile(path.join(outDir, "..", "..", "..", ".bf-badan-cek.png"));
}
