// Menggambar aset tema Panggung Cat Air (semua gambar orisinal, dibuat dari SVG di file ini).
// Pemakaian: node scripts/assets/panggung-cat-air.mjs   -> public/themes/panggung-cat-air/*.webp
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const OUT = path.resolve("public/themes/panggung-cat-air");
fs.mkdirSync(OUT, { recursive: true });

// Acak yang selalu sama setiap dijalankan, supaya gambar tidak berubah antar-build.
function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const f = (n) => Math.round(n * 10) / 10;

// Efek cat air: tepi bergelombang, butiran pigmen, dan tekstur kertas.
function paint(id, { disp = 10, freq = 0.012, grain = 0.1, gran = 0.16, seed = 3 } = {}) {
  return `
  <filter id="${id}" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="3" seed="${seed}" result="warp"/>
    <feDisplacementMap in="SourceGraphic" in2="warp" scale="${disp}" xChannelSelector="R" yChannelSelector="G" result="wet"/>
    <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="${seed + 7}" result="g1"/>
    <feColorMatrix in="g1" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  3 0 0 0 -1.4" result="g1a"/>
    <feComposite in="g1a" in2="wet" operator="in" result="pigment"/>
    <feColorMatrix in="pigment" type="matrix" values="0 0 0 0 0.2  0 0 0 0 0.05  0 0 0 0 0.05  0 0 0 ${gran} 0" result="pigmentA"/>
    <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="1" seed="${seed + 11}" result="g2"/>
    <feColorMatrix in="g2" type="matrix" values="0 0 0 0 0.3  0 0 0 0 0.25  0 0 0 0 0.2  -1 0 0 0 ${f(0.5 + grain)}" result="g2a"/>
    <feComposite in="g2a" in2="wet" operator="in" result="paper"/>
    <feMerge><feMergeNode in="wet"/><feMergeNode in="pigmentA"/><feMergeNode in="paper"/></feMerge>
  </filter>`;
}

async function save(name, svg, w, h, quality = 82) {
  fs.writeFileSync(path.join(OUT, `${name}.svg.tmp`), svg);
  await sharp(Buffer.from(svg), { density: 72 }).resize(w, h).webp({ quality, alphaQuality: 90 }).toFile(path.join(OUT, `${name}.webp`));
  fs.rmSync(path.join(OUT, `${name}.svg.tmp`));
  console.log("ok", name);
}

// ---------- Tirai merah (tertutup penuh) ----------
function curtain() {
  const W = 1080, H = 1920, r = rng(11), N = 12;
  const xt = [], xb = [];
  for (let i = 0; i <= N; i++) {
    const base = (i / N) * W;
    xt.push(i === 0 ? -10 : i === N ? W + 10 : base + (r() - 0.5) * 30);
    xb.push(i === 0 ? -30 : i === N ? W + 30 : base + (r() - 0.5) * 50);
  }
  let defs = paint("wc", { disp: 16, freq: 0.01, gran: 0.1, seed: 5 }) + paint("soft", { disp: 10, freq: 0.006, gran: 0, grain: 0.02, seed: 9 });
  defs += `<filter id="blur"><feGaussianBlur stdDeviation="22"/></filter><filter id="b4"><feGaussianBlur stdDeviation="5"/></filter>`;
  let folds = "", streaks = "", blooms = "";
  for (let i = 0; i < N; i++) {
    const light = 0.85 + r() * 0.3;
    const hl = `hsl(${352 + r() * 6},${62 + r() * 10}%,${f(46 * light)}%)`;
    defs += `<linearGradient id="f${i}" x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" stop-color="#3a030b"/><stop offset=".16" stop-color="#7c1120"/>
      <stop offset=".5" stop-color="${hl}"/><stop offset=".78" stop-color="#8a1727"/><stop offset=".95" stop-color="#4a0510"/><stop offset="1" stop-color="#3a030b"/></linearGradient>`;
    const yb = 1795 + r() * 40, depth = 55 + r() * 45, mid = (xb[i] + xb[i + 1]) / 2;
    folds += `<path fill="url(#f${i})" d="M${f(xt[i])} -20 L${f(xt[i + 1])} -20 L${f(xb[i + 1])} ${f(yb)} Q${f(mid)} ${f(yb + depth * 2)} ${f(xb[i])} ${f(yb)} Z"/>`;
    // Garis terang khas cat air, mengikuti tengah lipatan.
    for (let k = 0; k < 2; k++) {
      const t = 0.42 + r() * 0.2, x0 = xt[i] + (xt[i + 1] - xt[i]) * t, x1 = xb[i] + (xb[i + 1] - xb[i]) * t;
      const len = 0.55 + r() * 0.4;
      streaks += `<path d="M${f(x0)} ${f(r() * 120)} C${f(x0 + (r() - 0.5) * 30)} 600 ${f(x1 + (r() - 0.5) * 30)} 1200 ${f(x0 + (x1 - x0) * len)} ${f(1780 * len)}"
        stroke="#f8cfc8" stroke-opacity="${f(k ? 0.5 + r() * 0.3 : 0.2 + r() * 0.15)}" stroke-width="${f(k ? 2.5 + r() * 4 : 16 + r() * 18)}" fill="none" stroke-linecap="round"/>`;
    }
  }
  for (let i = 0; i < 46; i++) {
    blooms += `<ellipse cx="${f(r() * W)}" cy="${f(r() * 1800)}" rx="${f(40 + r() * 120)}" ry="${f(80 + r() * 260)}"
      fill="${r() > 0.55 ? "#e2626a" : "#5a0812"}" opacity="${f(0.1 + r() * 0.14)}"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>${defs}</defs>
    <g filter="url(#wc)">${folds}<g filter="url(#blur)">${blooms}</g></g>
    <g filter="url(#soft)"><g filter="url(#b4)">${streaks}</g></g></svg>`;
}

// ---------- Tirai samping kiri (yang kanan = cermin), lipitnya mengikuti tepi dalam yang melengkung ----------
function sideDrape() {
  const W = 480, H = 1920, r = rng(19), N = 7;
  // Tepi dalam: lebar di atas, mengecil di tengah seperti diikat, melebar lagi di ujung bawah.
  const inner = (y) => {
    const t = y / H;
    return 470 - 210 * Math.sin(Math.PI * Math.min(1, t * 1.05)) * (t < 0.62 ? 1 : 1 - (t - 0.62) * 0.9);
  };
  const ts = [0];
  for (let i = 1; i < N; i++) ts.push(i / N + (r() - 0.5) * 0.04);
  ts.push(1.02);
  let defs = paint("wc", { disp: 14, freq: 0.011, gran: 0.1, seed: 17 }) + paint("soft", { disp: 10, freq: 0.006, gran: 0, grain: 0.02, seed: 8 });
  defs += `<filter id="b4"><feGaussianBlur stdDeviation="5"/></filter><filter id="blur"><feGaussianBlur stdDeviation="20"/></filter>`;
  let folds = "", streaks = "", blooms = "";
  const hem = 1840;
  for (let i = 0; i < N; i++) {
    const light = 0.85 + r() * 0.3;
    defs += `<linearGradient id="s${i}" x1="0" x2="1"><stop offset="0" stop-color="#3a030b"/><stop offset=".18" stop-color="#7c1120"/>
      <stop offset=".5" stop-color="hsl(${353 + r() * 5},${64 + r() * 8}%,${f(45 * light)}%)"/><stop offset=".8" stop-color="#8a1727"/><stop offset="1" stop-color="#43040e"/></linearGradient>`;
    const left = [], right = [];
    for (let y = -20; y <= hem; y += 40) { left.push([f(ts[i] * inner(y) - (i ? 0 : 20)), y]); right.push([f(ts[i + 1] * inner(y)), y]); }
    const a = left[left.length - 1], b = right[right.length - 1], depth = 40 + r() * 40;
    folds += `<path fill="url(#s${i})" d="M${left.map((p) => p.join(" ")).join(" L")} Q${f((a[0] + b[0]) / 2)} ${f(hem + depth * 2)} ${b[0]} ${b[1]} L${right.reverse().map((p) => p.join(" ")).join(" L")} Z"/>`;
    const tc = (ts[i] + ts[i + 1]) / 2 + (r() - 0.5) * 0.04, pts = [];
    for (let y = 40 + r() * 100; y < hem * (0.6 + r() * 0.35); y += 60) pts.push(`${f(tc * inner(y))} ${f(y)}`);
    streaks += `<path d="M${pts.join(" L")}" stroke="#f8cfc8" stroke-opacity="${f(0.45 + r() * 0.3)}" stroke-width="${f(2.5 + r() * 4)}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
    streaks += `<path d="M${pts.join(" L")}" stroke="#f8cfc8" stroke-opacity=".18" stroke-width="${f(16 + r() * 14)}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  for (let i = 0; i < 18; i++) blooms += `<ellipse cx="${f(r() * 380)}" cy="${f(r() * 1800)}" rx="${f(30 + r() * 80)}" ry="${f(80 + r() * 200)}" fill="${r() > 0.55 ? "#e2626a" : "#5a0812"}" opacity="${f(0.1 + r() * 0.12)}"/>`;
  // Bayangan di tepi dalam supaya tirai tengah terasa berada di belakang.
  const edge = [], sil = [];
  for (let y = -20; y <= hem; y += 40) { edge.push(`${f(inner(y) - 6)} ${y}`); sil.push(`${f(inner(y))} ${y}`); }
  defs += `<clipPath id="sil"><path d="M-30 -20 L${sil.join(" L")} L${f(inner(hem))} ${hem + 60} L-30 ${hem + 60} Z"/></clipPath>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>${defs}</defs>
    <g filter="url(#wc)">${folds}<g clip-path="url(#sil)"><g filter="url(#blur)">${blooms}</g></g></g>
    <g filter="url(#soft)"><g clip-path="url(#sil)"><g filter="url(#b4)">${streaks}<path d="M${edge.join(" L")}" stroke="#2a0207" stroke-opacity=".45" stroke-width="10" fill="none"/></g></g></g></svg>`;
}

// ---------- Lambrekin (tirai gantung di atas) dengan tali emas ----------
function valance() {
  const W = 1080, H = 360, r = rng(23);
  let defs = paint("wc", { disp: 12, freq: 0.018, gran: 0.18, seed: 13 });
  defs += `<linearGradient id="sw" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#5c0914"/><stop offset=".55" stop-color="#a51f30"/><stop offset="1" stop-color="#7c1020"/></linearGradient>
  <linearGradient id="gold" x1="0" x2="1"><stop offset="0" stop-color="#9c7630"/><stop offset=".5" stop-color="#e3c57a"/><stop offset="1" stop-color="#a27c34"/></linearGradient>`;
  const swags = [[-120, 300], [240, 840], [780, 1200]];
  let body = `<rect x="-20" y="-20" width="${W + 40}" height="64" fill="#62101b"/>`;
  const order = [0, 2, 1];
  for (const i of order) {
    const [a, b] = swags[i], w = b - a, d = i === 1 ? 250 : 215;
    body += `<path fill="url(#sw)" d="M${a} 20 C${a + w * 0.12} ${d + 40} ${b - w * 0.12} ${d + 40} ${b} 20 Z"/>`;
    for (let k = 1; k <= 5; k++) {
      const t = k / 6, inset = w * 0.06 * k, dd = 20 + (d + 10) * t;
      body += `<path d="M${a + inset} 20 C${a + inset + w * 0.1} ${dd} ${b - inset - w * 0.1} ${dd} ${b - inset} 20"
        fill="none" stroke="${k % 2 ? "#4c0610" : "#e6767a"}" stroke-opacity="${k % 2 ? 0.5 : 0.42}" stroke-width="${f(5 + r() * 6)}" stroke-linecap="round"/>`;
    }
    body += `<path d="M${a} 20 C${a + w * 0.12} ${d + 40} ${b - w * 0.12} ${d + 40} ${b} 20" fill="none" stroke="url(#gold)" stroke-width="7"/>`;
  }
  // Simpul dan rumbai emas di sambungan.
  for (const x of [270, 810]) {
    body += `<circle cx="${x}" cy="30" r="20" fill="url(#gold)"/><path d="M${x} 46 L${x} 150" stroke="url(#gold)" stroke-width="5"/>
      <path d="M${x - 16} 150 Q${x} 132 ${x + 16} 150 L${x + 22} 228 Q${x} 240 ${x - 22} 228 Z" fill="url(#gold)"/>`;
    for (let k = -3; k <= 3; k++) body += `<path d="M${x + k * 6} 168 L${x + k * 7.5} 230" stroke="#7d5a1d" stroke-opacity=".5" stroke-width="1.5"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>${defs}</defs><g filter="url(#wc)">${body}</g></svg>`;
}

// ---------- Gapura batu dengan langit lembut dan anak tangga ----------
function arch() {
  const W = 1080, H = 1920, r = rng(41);
  const L = 175, R = 905, cx = 540, rad = (R - L) / 2, spring = 760, floor = 1560;
  const opening = (o = 0) => `M${L - o} ${floor} L${L - o} ${spring} A${rad + o} ${rad + o} 0 0 1 ${R + o} ${spring} L${R + o} ${floor}`;
  let defs = paint("wc", { disp: 9, freq: 0.014, gran: 0.06, grain: 0.06, seed: 21 }) + paint("sky", { disp: 26, freq: 0.006, gran: 0.05, seed: 2 });
  defs += `<filter id="blur"><feGaussianBlur stdDeviation="30"/></filter><filter id="blur2"><feGaussianBlur stdDeviation="8"/></filter>
  <linearGradient id="skyg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#bfc8e0"/><stop offset=".45" stop-color="#dcd8e6"/><stop offset="1" stop-color="#f3e7dc"/></linearGradient>
  <radialGradient id="vig" cx=".5" cy=".45" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#5a3c1c" stop-opacity=".28"/></radialGradient>
  <linearGradient id="step" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#f4ead7"/><stop offset=".25" stop-color="#e2d0ae"/><stop offset="1" stop-color="#cdb48a"/></linearGradient>
  <clipPath id="hole"><path d="${opening()} Z"/></clipPath>`;
  let wall = `<rect width="${W}" height="${H}" fill="#e9dbc0"/>`;
  for (let i = 0; i < 22; i++) wall += `<ellipse cx="${f(r() * W)}" cy="${f(r() * floor)}" rx="${f(90 + r() * 200)}" ry="${f(60 + r() * 140)}" fill="${r() > 0.5 ? "#dcc7a3" : "#f4e9d5"}" opacity=".4"/>`;
  // Langit di dalam lengkung.
  let sky = `<rect x="${L}" y="0" width="${R - L}" height="${floor}" fill="url(#skyg)"/>`;
  for (let i = 0; i < 16; i++) sky += `<ellipse cx="${f(L + r() * (R - L))}" cy="${f(500 + r() * 900)}" rx="${f(90 + r() * 150)}" ry="${f(30 + r() * 50)}" fill="#fbf7f3" opacity="${f(0.35 + r() * 0.35)}"/>`;
  for (let i = 0; i < 6; i++) sky += `<ellipse cx="${f(L + r() * (R - L))}" cy="${f(420 + r() * 500)}" rx="${f(120 + r() * 120)}" ry="${f(40 + r() * 40)}" fill="#a9b3d4" opacity=".25"/>`;
  // Profil lengkung (lapisan terang-gelap).
  let mould = "";
  [[96, "#c4a77a", 30], [74, "#f8f0e0", 20], [56, "#b0915f", 14], [36, "#faf3e6", 24], [16, "#c9ad80", 16], [2, "#8f7046", 10]].forEach(([o, c, w]) => {
    mould += `<path d="${opening(o)}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
  });
  // Pilaster beralur di kiri-kanan.
  let pil = "";
  for (const [x0, x1] of [[40, L - 74], [R + 74, W - 40]]) {
    pil += `<rect x="${x0}" y="${spring - 120}" width="${x1 - x0}" height="${floor - spring + 120}" fill="#e3d1b0"/>`;
    for (let k = 1; k < 4; k++) {
      const x = x0 + ((x1 - x0) * k) / 4;
      pil += `<path d="M${x} ${spring - 40} L${x} ${floor - 30}" stroke="#bda37a" stroke-width="6" stroke-linecap="round"/><path d="M${x + 5} ${spring - 40} L${x + 5} ${floor - 30}" stroke="#f8efde" stroke-width="3"/>`;
    }
    pil += `<rect x="${x0 - 14}" y="${spring - 150}" width="${x1 - x0 + 28}" height="34" fill="#f3e7d0"/><rect x="${x0 - 8}" y="${spring - 116}" width="${x1 - x0 + 16}" height="14" fill="#c4aa80"/>`;
  }
  // Batu kunci dengan ukiran bunga melati (lima kelopak).
  let key = `<path d="M${cx - 62} ${spring - rad - 96} L${cx + 62} ${spring - rad - 96} L${cx + 44} ${spring - rad + 26} L${cx - 44} ${spring - rad + 26} Z" fill="#efe2c8" stroke="#b79b6f" stroke-width="5"/>`;
  const ky = spring - rad - 36;
  for (let k = 0; k < 5; k++) {
    key += `<ellipse cx="${cx}" cy="${ky - 20}" rx="11" ry="21" fill="#fbf5e8" stroke="#a88b5e" stroke-width="3" transform="rotate(${k * 72} ${cx} ${ky})"/>`;
  }
  key += `<circle cx="${cx}" cy="${ky}" r="7" fill="#c8a65b"/>`;
  // Sulur ukiran di bahu lengkung.
  let scroll = "";
  for (const s of [1, -1]) {
    const x = cx + s * 250, y = spring - rad + 10;
    scroll += `<path d="M${cx + s * 70} ${y - 70} C${x} ${y - 120} ${x + s * 120} ${y - 40} ${x + s * 60} ${y + 30} C${x + s * 20} ${y + 70} ${x - s * 30} ${y + 20} ${x + s * 10} ${y - 10} C${x + s * 40} ${y - 30} ${x + s * 60} ${y + 10} ${x + s * 40} ${y + 20}"
      fill="none" stroke="#b39769" stroke-width="7" stroke-linecap="round"/>
      <path d="M${x + s * 60} ${y + 30} C${x + s * 120} ${y + 60} ${x + s * 190} ${y + 40} ${x + s * 250} ${y + 90}" fill="none" stroke="#b39769" stroke-width="6" stroke-linecap="round"/>`;
    for (let k = 0; k < 4; k++) scroll += `<ellipse cx="${x + s * (90 + k * 40)}" cy="${y + 50 + k * 8}" rx="18" ry="8" fill="#d8c29b" transform="rotate(${s * (25 - k * 10)} ${x + s * (90 + k * 40)} ${y + 50 + k * 8})"/>`;
  }
  // Anak tangga.
  let steps = "";
  [[floor, 120], [floor + 110, 130], [floor + 230, 140]].forEach(([y, h], i) => {
    steps += `<rect x="${-20 + i * -10}" y="${y}" width="${W + 40}" height="${h}" fill="url(#step)"/><path d="M0 ${y + 4} L${W} ${y + 4}" stroke="#fbf5ea" stroke-width="7"/><path d="M0 ${y + h - 6} L${W} ${y + h - 6}" stroke="#b1966a" stroke-width="5" stroke-opacity=".7"/>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>${defs}</defs>
    <g filter="url(#wc)"><g filter="url(#blur)">${wall}</g></g>
    <g clip-path="url(#hole)"><g filter="url(#sky)">${sky}</g></g>
    <path d="${opening(-4)} " fill="none" stroke="#6f5434" stroke-opacity=".35" stroke-width="40" filter="url(#blur2)" clip-path="url(#hole)"/>
    <g filter="url(#wc)">${pil}${mould}${scroll}${key}${steps}</g>
    <rect width="${W}" height="${H}" fill="url(#vig)"/></svg>`;
}

// ---------- Pohon cemara bertabur melati ----------
function shrub() {
  const W = 220, H = 1100, r = rng(77);
  const pal = ["#3d5822", "#506f2b", "#6a8a36", "#86a244", "#a7bb5f"];
  let defs = paint("wc", { disp: 14, freq: 0.03, gran: 0.2, seed: 31 });
  let blobs = "";
  // Bentuk cemara: lebar di bawah, runcing di atas.
  const width = (y) => 16 + 78 * Math.pow(y / H, 0.6);
  for (let i = 0; i < 300; i++) {
    const y = 30 + Math.pow(r(), 0.8) * (H - 70), w = width(y), x = W / 2 + (r() * 2 - 1) * w * 0.9;
    const side = (x - W / 2) / w; // -1 kiri (terang) .. 1 kanan (gelap)
    const idx = Math.max(0, Math.min(4, Math.round(2.4 - side * 1.6 + (r() - 0.5) * 1.6)));
    blobs += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(11 + r() * 18)}" ry="${f(8 + r() * 13)}" fill="${pal[idx]}" opacity="${f(0.75 + r() * 0.25)}" transform="rotate(${f(r() * 180)} ${f(x)} ${f(y)})"/>`;
  }
  let flowers = "";
  for (let i = 0; i < 26; i++) {
    const y = 120 + r() * (H - 220), w = width(y), x = W / 2 + (r() * 2 - 1) * w * 0.8, s = 0.6 + r() * 0.6;
    flowers += `<g transform="translate(${f(x)} ${f(y)}) scale(${f(s)})">`;
    for (let k = 0; k < 5; k++) flowers += `<ellipse cx="0" cy="-7" rx="4" ry="7.5" fill="#fffdf6" transform="rotate(${k * 72})"/>`;
    flowers += `<circle r="2.4" fill="#e7c45c"/></g>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>${defs}</defs><g filter="url(#wc)">${blobs}${flowers}</g></svg>`;
}

// ---------- Merpati terbang (menghadap kanan) ----------
function dove() {
  const W = 440, H = 340;
  let defs = paint("wc", { disp: 5, freq: 0.03, gran: 0.08, seed: 44 });
  const shade = "#bfc6d4";
  let body = `
    <path d="M40 200 L118 168 L104 214 Z" fill="#f4f2ee" stroke="${shade}" stroke-width="4"/>
    <path d="M30 186 L110 176 M36 206 L108 194" stroke="${shade}" stroke-width="3"/>
    <path d="M100 196 C140 140 250 140 300 160 C326 170 340 160 356 142 C380 120 420 136 416 168 C412 196 386 206 362 222 C300 262 200 262 140 236 C120 226 106 214 100 196 Z" fill="#fbfaf6" stroke="${shade}" stroke-width="4"/>
    <path d="M414 156 L438 164 L413 171 Z" fill="#d79d74"/>
    <circle cx="394" cy="152" r="5" fill="#3a2d2a"/>
    <path d="M190 178 C170 110 150 60 120 20 C190 40 250 90 280 168 Z" fill="#fdfcf8" stroke="${shade}" stroke-width="4"/>
    <path d="M150 54 C190 80 222 118 240 160 M130 30 C160 60 190 110 205 165 M180 44 C220 76 250 120 262 166" fill="none" stroke="${shade}" stroke-width="3"/>
    <path d="M220 180 C230 130 270 90 330 70 C320 120 300 160 270 186 Z" fill="#f0eff0" stroke="${shade}" stroke-width="4"/>
    <path d="M180 236 C220 244 270 242 320 222" fill="none" stroke="${shade}" stroke-width="4"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>${defs}</defs><g filter="url(#wc)">${body}</g></svg>`;
}

// ---------- Kain gantung berlipit (dipegang di dua sudut atas) ----------
function cloth() {
  const W = 940, H = 380, r = rng(90);
  let defs = paint("wc", { disp: 6, freq: 0.02, gran: 0.05, seed: 55 });
  defs += `<linearGradient id="cl" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fdfbf6"/><stop offset=".55" stop-color="#f1ece3"/><stop offset="1" stop-color="#d8d6d6"/></linearGradient>
  <filter id="b3"><feGaussianBlur stdDeviation="3"/></filter>`;
  // Tepi atas melengkung dangkal, tepi bawah menggantung dalam; ujung kiri-kanan jatuh sebagai ekor kain.
  const P = [70, 50], Q = [870, 50];
  let body = `<path d="M${P[0]} ${P[1]} C300 170 640 170 ${Q[0]} ${Q[1]}
    C890 120 905 230 930 340 C900 352 872 344 846 330 C820 300 800 270 780 250
    C620 345 320 345 160 250 C140 270 120 300 94 330 C68 344 40 352 10 340 C35 230 50 120 ${P[0]} ${P[1]} Z" fill="url(#cl)" stroke="#c6c7cc" stroke-width="3"/>`;
  // Lipatan menggantung, sejajar tepi bawah.
  for (let k = 1; k <= 7; k++) {
    const t = k / 8, sag = 150 + 175 * t, inX = 90 + 60 * t;
    body += `<path d="M${f(P[0] + 10 + 18 * t)} ${f(P[1] + 6 + 26 * t)} C${f(300 - 30 * t)} ${f(sag)} ${f(640 + 30 * t)} ${f(sag)} ${f(Q[0] - 10 - 18 * t)} ${f(Q[1] + 6 + 26 * t)}"
      fill="none" stroke="${k % 2 ? "#aeb4c3" : "#ffffff"}" stroke-opacity="${k % 2 ? 0.55 + r() * 0.2 : 0.95}" stroke-width="${f(k % 2 ? 6 + r() * 5 : 4 + r() * 4)}" stroke-linecap="round" filter="url(#b3)"/>`;
    void inX;
  }
  // Ekor kain.
  for (const s of [1, -1]) {
    const x = s > 0 ? 70 : 870;
    body += `<path d="M${x} 60 C${x - s * 20} 160 ${x - s * 36} 250 ${x - s * 50} 335" fill="none" stroke="#b7bcc8" stroke-width="6" filter="url(#b3)"/>
      <path d="M${x + s * 20} 90 C${x + s * 15} 170 ${x + s * 10} 230 ${x - s * 10} 320" fill="none" stroke="#ffffff" stroke-width="5" filter="url(#b3)"/>`;
  }
  // Simpul kecil di tiap sudut, tempat merpati memegang kain.
  body += `<circle cx="${P[0]}" cy="${P[1]}" r="16" fill="#f3efe7" stroke="#c6c7cc" stroke-width="3"/><circle cx="${Q[0]}" cy="${Q[1]}" r="16" fill="#f3efe7" stroke="#c6c7cc" stroke-width="3"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>${defs}</defs><g filter="url(#wc)">${body}</g></svg>`;
}

await save("tirai", curtain(), 900, 1600);
await save("lambrekin", valance(), 1080, 360);
await save("tirai-samping", sideDrape(), 400, 1600);
await save("gapura", arch(), 900, 1600, 62);
await save("cemara", shrub(), 180, 900);
await save("merpati", dove(), 330, 255);
await save("kain", cloth(), 705, 285);

// Gambar katalog 780x1040: gapura, cemara, merpati, kain, dan tirai yang setengah terangkat.
const g = (n, w) => sharp(path.join(OUT, `${n}.webp`)).resize(w).toBuffer();
const flop = async (n, w) => sharp(await g(n, w)).flop().toBuffer();
const tirai = await sharp(path.join(OUT, "tirai.webp")).resize(780, 1387).extract({ left: 0, top: 1387 - 430, width: 780, height: 430 }).toBuffer();
await sharp(await sharp(path.join(OUT, "gapura.webp")).resize(780, 1387).extract({ left: 0, top: 200, width: 780, height: 1040 }).toBuffer())
  .composite([
    { input: await g("cemara", 96), left: 150, top: 420 },
    { input: await flop("cemara", 96), left: 534, top: 420 },
    { input: await g("kain", 560), left: 110, top: 780 },
    { input: await g("merpati", 170), left: 40, top: 700 },
    { input: await flop("merpati", 170), left: 570, top: 700 },
    { input: tirai, left: 0, top: 0 },
    { input: await sharp(path.join(OUT, "tirai-samping.webp")).resize(230, 1040, { fit: "fill" }).extract({ left: 90, top: 0, width: 140, height: 1040 }).toBuffer(), left: 0, top: 0 },
    { input: await sharp(path.join(OUT, "tirai-samping.webp")).resize(230, 1040, { fit: "fill" }).flop().extract({ left: 0, top: 0, width: 140, height: 1040 }).toBuffer(), left: 640, top: 0 },
    { input: await g("lambrekin", 780), left: 0, top: 0 },
  ])
  .webp({ quality: 82 }).toFile(path.join(OUT, "sampul.webp"));
console.log("ok sampul");
