// Menyiapkan gambar mesin Tuas Cinta dari gambar yang diberikan pemilik toko: tuas (batang + kenop) dihapus dari gambar
// karena tuas digambar ulang dengan CSS supaya bisa ditarik, lalu gambar dipotong ke badan mesin.
// Pemakaian: node scripts/assets/tuas-cinta-mesin.mjs <gambar-asli.png> public/themes/tuas-cinta/mesin.webp <pratinjau.png>
import sharp from "sharp";
const src = process.argv[2], out = process.argv[3], dbg = process.argv[4];
const { data, info } = await sharp(src).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const W = info.width, H = info.height, C = info.channels;
const px = (x, y) => (y * W + x) * C;
// Hapus tuas (batang + kenop) dari gambar: isi dengan warna dinding dari kolom di kanannya, per baris.
for (let y = 315; y <= 648; y++) {
  const acc = [0, 0, 0];
  for (let x = 1205; x < 1230; x++) for (let c = 0; c < 3; c++) acc[c] += data[px(x, y) + c];
  const col = acc.map((v) => v / 25);
  for (let x = 1074; x <= 1200; x++) {
    // jangan timpa badan mesin (hijau) di tepi kiri area
    const i = px(x, y);
    const g = data[i + 1], r = data[i], b = data[i + 2];
    const greenBody = g > r + 8 && g > b && x < 1080;
    if (!greenBody) for (let c = 0; c < 3; c++) data[i + c] = col[c];
  }
}
// Latar dinding krem dibuat transparan: isi banjir dari tepi gambar, hanya piksel krem pucat (bukan hijau, emas, atau lampu).
const wall = (i) => { const r = data[i], g = data[i + 1], b = data[i + 2]; return r >= g - 2 && g >= b - 2 && r - b < 48 && r > 150; };
const mask = new Uint8Array(W * H);
const stack = [];
for (let x = 0; x < W; x++) { stack.push(x, (H - 1) * W + x); }
for (let y = 0; y < H; y++) { stack.push(y * W, y * W + W - 1); }
while (stack.length) {
  const k = stack.pop();
  if (mask[k] || !wall(k * C)) continue;
  mask[k] = 1;
  const x = k % W, y = (k - x) / W;
  if (x > 0) stack.push(k - 1);
  if (x < W - 1) stack.push(k + 1);
  if (y > 0) stack.push(k - W);
  if (y < H - 1) stack.push(k + W);
}
const alpha = Buffer.alloc(W * H);
for (let k = 0; k < W * H; k++) alpha[k] = mask[k] ? 0 : 255;
const soft = await sharp(alpha, { raw: { width: W, height: H, channels: 1 } }).blur(1.2).extractChannel(0).raw().toBuffer();
const rgba = Buffer.alloc(W * H * 4);
for (let k = 0; k < W * H; k++) { rgba[k * 4] = data[k * C]; rgba[k * 4 + 1] = data[k * C + 1]; rgba[k * 4 + 2] = data[k * C + 2]; rgba[k * 4 + 3] = Math.min(soft[k], mask[k] ? 0 : 255); }
const img = () => sharp(rgba, { raw: { width: W, height: H, channels: 4 } }).extract({ left: 250, top: 0, width: 960, height: 1080 });
await img().webp({ quality: 88, alphaQuality: 90 }).toFile(out);
await sharp(await img().resize(480).png().toBuffer()).flatten({ background: "#6d8f78" }).png().toFile(dbg);
console.log("ok");
