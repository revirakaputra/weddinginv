// Tuas Cinta versi 3D: mesin tuas dimodelkan dengan three.js mengikuti gambar pemilik toko
// (badan hijau sage membulat, lengkung dengan papan krem "SIMPAN TANGGALNYA" dan lampu, jendela gulungan emas,
// tiga tombol emas, celah emas, dudukan tuas emas di sisi kanan, batang krom pendek, dan bola koral kecil).
// Dipakai di atas versi 2D: bila WebGL tidak ada atau perangkat lemah, versi 2D tetap tampil.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

export const HEART = "♡";
const SLOTS = 6; // simbol di keliling tiap gulungan, berjarak lebar supaya hanya satu yang tampil
const STEP = (Math.PI * 2) / SLOTS;

export type Slot3D = {
  /** Memutar ketiga gulungan ke nilai tujuan; kiri berhenti lebih dulu. onStop(i) tiap gulungan berhenti. */
  spin: (targets: string[], fill: (reel: number, k: number) => string, onStop?: (reel: number) => void) => void;
  /** Tuas ditarik ke depan lalu memantul kembali. */
  pull: () => void;
  /** Semua lampu berkedip bersama (hasil akhir). */
  win: () => void;
  dispose: () => void;
};

/** Perangkat yang sanggup menjalankan versi 3D dengan lancar. */
export function canRun3D() {
  if (typeof window === "undefined") return false;
  const nav = navigator as Navigator & { deviceMemory?: number };
  if ((nav.hardwareConcurrency ?? 8) <= 2 || (nav.deviceMemory ?? 8) <= 2) return false;
  try {
    return !!document.createElement("canvas").getContext("webgl2");
  } catch {
    return false;
  }
}

// ---------- bentuk ----------
function roundedRect(w: number, h: number, r: number, cx = 0, cy = 0) {
  const s = new THREE.Shape();
  const x = cx - w / 2, y = cy - h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
function roundedHole(w: number, h: number, r: number, cx = 0, cy = 0) {
  const p = new THREE.Path();
  const x = cx - w / 2, y = cy - h / 2;
  p.moveTo(x + r, y);
  p.lineTo(x + w - r, y);
  p.quadraticCurveTo(x + w, y, x + w, y + r);
  p.lineTo(x + w, y + h - r);
  p.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  p.lineTo(x + r, y + h);
  p.quadraticCurveTo(x, y + h, x, y + h - r);
  p.lineTo(x, y + r);
  p.quadraticCurveTo(x, y, x + r, y);
  return p;
}
function halfEllipse(rx: number, ry: number) {
  const s = new THREE.Shape();
  s.moveTo(-rx, 0);
  s.absellipse(0, 0, rx, ry, Math.PI, 0, true, 0);
  s.lineTo(-rx, 0);
  return s;
}
function extrude(shape: THREE.Shape, depth: number, bevel: number) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 5, curveSegments: 40 });
  g.translate(0, 0, -depth / 2);
  return g;
}

// ---------- tekstur tulisan ----------
function textTexture(text: string, opts: { w: number; h: number; font: string; color: string; ornament?: boolean }) {
  const c = document.createElement("canvas");
  c.width = opts.w;
  c.height = opts.h;
  const g = c.getContext("2d")!;
  g.clearRect(0, 0, c.width, c.height);
  g.fillStyle = opts.color;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = opts.font;
  // perkecil huruf sampai muat di dalam bidang
  let size = parseFloat(opts.font.match(/(\d+)px/)?.[1] ?? "100");
  while (g.measureText(text).width > c.width * (opts.ornament ? 0.78 : 0.86) && size > 10) {
    size -= 4;
    g.font = opts.font.replace(/\d+px/, `${size}px`);
  }
  g.fillText(text, c.width / 2, opts.ornament ? c.height * 0.42 : c.height / 2);
  if (opts.ornament) {
    const y = c.height * 0.72, cx = c.width / 2;
    g.strokeStyle = opts.color;
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(cx - c.width * 0.2, y); g.lineTo(cx - c.width * 0.04, y);
    g.moveTo(cx + c.width * 0.04, y); g.lineTo(cx + c.width * 0.2, y);
    g.stroke();
    g.beginPath(); // bintang kecil empat sudut
    const r = c.height * 0.07;
    g.moveTo(cx, y - r); g.lineTo(cx + r * 0.25, y); g.lineTo(cx, y + r); g.lineTo(cx - r * 0.25, y); g.closePath();
    g.moveTo(cx - r, y); g.lineTo(cx, y - r * 0.25); g.lineTo(cx + r, y); g.lineTo(cx, y + r * 0.25); g.closePath();
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function createSlot3D(canvas: HTMLCanvasElement, opts: {
  values: [string, string, string];
  base?: string; // alamat folder gambar, default /themes/tuas-cinta
  onLever?: () => void;
  interactive?: boolean;
}): Slot3D {
  const base = opts.base ?? "/themes/tuas-cinta";
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  // Pemetaan nada netral menjaga warna dasar tetap seperti lembar acuan (ACES membuatnya pucat).
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.setClearColor(0xffffff, 0);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = env;
  const key = new THREE.DirectionalLight(0xfff6ea, 0.4);
  key.position.set(-4, 10, 12);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xffffff, 0.2);
  rim.position.set(8, 4, -6);
  scene.add(rim);

  // ---------- bahan ----------
  // Warna diambil dari lembar acuan. Ruang pantul (environment) sangat terang, jadi bahan tak berlogam hanya
  // memakai sebagian kecilnya; logam (emas, krom) memakai penuh supaya tetap berkilau.
  const DIFFUSE_ENV = 0.45;
  const sage = new THREE.MeshPhysicalMaterial({ color: 0x7faa7c, roughness: 0.55, clearcoat: 0.15, clearcoatRoughness: 0.4, envMapIntensity: DIFFUSE_ENV });
  const sageDark = new THREE.MeshPhysicalMaterial({ color: 0x77a173, roughness: 0.6, clearcoat: 0.1, clearcoatRoughness: 0.4, envMapIntensity: DIFFUSE_ENV });
  const gold = new THREE.MeshStandardMaterial({ color: 0xd8a94c, metalness: 1, roughness: 0.22 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xd6d9dc, metalness: 1, roughness: 0.15 });
  const coral = new THREE.MeshPhysicalMaterial({ color: 0xe8825a, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.1, envMapIntensity: DIFFUSE_ENV });
  const cream = new THREE.MeshPhysicalMaterial({ color: 0xf1e8d6, roughness: 0.4, clearcoat: 0.2, clearcoatRoughness: 0.3, envMapIntensity: DIFFUSE_ENV });
  const plaqueMat = new THREE.MeshPhysicalMaterial({ color: 0xf8eedc, roughness: 0.5, clearcoat: 0.1, envMapIntensity: DIFFUSE_ENV });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1a1612, roughness: 0.8 });

  const machine = new THREE.Group();
  scene.add(machine);
  const own: THREE.BufferGeometry[] = [];
  const add = (g: THREE.BufferGeometry, m: THREE.Material, parent: THREE.Object3D = machine) => {
    own.push(g);
    const mesh = new THREE.Mesh(g, m);
    parent.add(mesh);
    return mesh;
  };

  // Ukuran mengikuti lembar acuan pemilik toko (1 satuan = 100 piksel). Badan: lebar 6.46, tinggi 5.27, alas di y = 0.
  const BW = 6.46, BH = 5.27, BD = 2.5, FRONT = BD / 2 + 0.15;
  const WIN = { w: 5.5, h: 1.8, y: 3.94 };
  // Badan dengan lubang jendela gulungan.
  const body = roundedRect(BW - 0.3, BH - 0.3, 0.42, 0, BH / 2);
  body.holes.push(roundedHole(WIN.w, WIN.h, 0.12, 0, WIN.y));
  add(extrude(body, BD, 0.15), sage);
  // Ruang di balik jendela.
  add(new THREE.BoxGeometry(WIN.w, WIN.h, 0.1).translate(0, WIN.y, -BD / 2 + 0.1), dark);
  // Bingkai jendela emas dan dua sekat.
  const winFrame = roundedRect(WIN.w + 0.2, WIN.h + 0.22, 0.22, 0, WIN.y);
  winFrame.holes.push(roundedHole(WIN.w - 0.02, WIN.h - 0.02, 0.12, 0, WIN.y));
  add(extrude(winFrame, 0.14, 0.06), gold).position.z = FRONT;
  for (const x of [-0.86, 0.98]) add(new RoundedBoxGeometry(0.15, WIN.h, 0.3, 2, 0.06), gold).position.set(x, WIN.y, FRONT - 0.12);

  // Lengkung atas (sedikit mundur dari muka badan), papan krem bertulisan, bingkai emas, dan lampu.
  const arch = add(extrude(halfEllipse(2.8, 1.95), 1.6, 0.1), sage);
  arch.position.set(0, BH - 0.08, -0.15);
  const plaque = add(extrude(halfEllipse(2.14, 1.42), 0.1, 0.04), plaqueMat);
  plaque.position.set(0, BH - 0.02, 0.8);
  const rimCurve = new THREE.EllipseCurve(0, 0, 2.2, 1.48, 0, Math.PI, false, 0);
  const rimPts = rimCurve.getPoints(60).map((p) => new THREE.Vector3(p.x, p.y, 0));
  add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rimPts), 80, 0.055, 10, false), gold).position.set(0, BH - 0.02, 0.88);
  add(new THREE.CylinderGeometry(0.05, 0.05, 4.45, 10).rotateZ(Math.PI / 2), gold).position.set(0, BH + 0.02, 0.88);
  const label = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 1.27), new THREE.MeshBasicMaterial({
    map: textTexture("SIMPAN TANGGALNYA", { w: 1024, h: 325, font: '600 120px "Cormorant Garamond", Georgia, serif', color: "#24382b", ornament: true }),
    transparent: true, toneMapped: false,
  }));
  label.position.set(0, BH + 0.52, 0.92);
  machine.add(label);
  own.push(label.geometry);

  const bulbs: THREE.MeshStandardMaterial[] = [];
  const BULBS = 14;
  const bulbGeo = new THREE.SphereGeometry(0.135, 20, 14);
  const socketGeo = new THREE.CylinderGeometry(0.12, 0.14, 0.1, 16).rotateX(Math.PI / 2);
  own.push(bulbGeo, socketGeo);
  for (let i = 0; i < BULBS; i++) {
    const a = Math.PI - 0.1 - (i / (BULBS - 1)) * (Math.PI - 0.2);
    const x = Math.cos(a) * 2.47, y = BH + Math.sin(a) * 1.7;
    const m = new THREE.MeshStandardMaterial({ color: 0xfff3cf, emissive: 0xffd27a, emissiveIntensity: 0.3, roughness: 0.25 });
    bulbs.push(m);
    const bulb = new THREE.Mesh(bulbGeo, m);
    bulb.position.set(x, y, 0.82);
    machine.add(bulb);
    const socket = new THREE.Mesh(socketGeo, gold);
    socket.position.set(x, y, 0.74);
    machine.add(socket);
  }

  // Gulungan: silinder krem berporos mendatar dengan simbol di kelilingnya.
  const symbolCache = new Map<string, THREE.Texture>();
  const loader = new THREE.TextureLoader();
  const heartTex = loader.load(`${base}/hati.webp`, (t) => { t.colorSpace = THREE.SRGBColorSpace; });
  const symbolTexture = (v: string) => {
    if (v === HEART) return heartTex;
    let t = symbolCache.get(v);
    if (!t) {
      t = textTexture(v, { w: 256, h: 256, font: `600 ${v.length > 2 ? 110 : 160}px "Cormorant Garamond", Georgia, serif`, color: "#24382b" });
      symbolCache.set(v, t);
    }
    return t;
  };
  const R = 1.05, RW = 1.66;
  const reelGeo = new THREE.CylinderGeometry(R, R, RW, 64, 1, false).rotateZ(Math.PI / 2);
  const symGeo = new THREE.PlaneGeometry(0.8, 0.8);
  own.push(reelGeo, symGeo);
  type ReelState = { group: THREE.Group; syms: THREE.Mesh[]; angle: number; from: number; to: number; t0: number; dur: number; spinning: boolean; front: number; onStop?: () => void };
  const reels: ReelState[] = [-1.78, 0.06, 1.9].map((x, i) => {
    const group = new THREE.Group();
    group.position.set(x, WIN.y, FRONT - 0.12 - R);
    machine.add(group);
    group.add(new THREE.Mesh(reelGeo, cream));
    const syms: THREE.Mesh[] = [];
    for (let k = 0; k < SLOTS; k++) {
      const m = new THREE.Mesh(symGeo, new THREE.MeshBasicMaterial({ map: symbolTexture(k === 0 ? opts.values[i] : HEART), transparent: true, toneMapped: false, depthWrite: false }));
      const th = k * STEP;
      m.position.set(0, R * Math.sin(th) * 1.003, R * Math.cos(th) * 1.003);
      m.rotation.x = -th;
      group.add(m);
      syms.push(m);
    }
    return { group, syms, angle: 0, from: 0, to: 0, t0: 0, dur: 0, spinning: false, front: 0 };
  });
  const setSym = (r: ReelState, k: number, v: string) => { (r.syms[k].material as THREE.MeshBasicMaterial).map = symbolTexture(v); (r.syms[k].material as THREE.MeshBasicMaterial).needsUpdate = true; };
  // Hanya simbol di depan yang tampil jelas; yang mendekati tepi jendela memudar, seperti di gambar acuan.
  const fadeSymbols = (r: ReelState) => {
    r.syms.forEach((m, k) => {
      let d = (k * STEP - r.angle) % (Math.PI * 2);
      if (d > Math.PI) d -= Math.PI * 2;
      if (d < -Math.PI) d += Math.PI * 2;
      const o = Math.min(1, Math.max(0, 1 - (Math.abs(d) - 0.22) / 0.2));
      (m.material as THREE.MeshBasicMaterial).opacity = o;
      m.visible = o > 0.01;
    });
  };
  reels.forEach(fadeSymbols);

  // Tombol emas.
  const buttons: { mesh: THREE.Group; t0: number }[] = [];
  const domeGeo = new THREE.SphereGeometry(0.3, 32, 20).scale(1, 1, 0.55);
  const ringGeo = new THREE.TorusGeometry(0.33, 0.06, 14, 40);
  own.push(domeGeo, ringGeo);
  for (const x of [-1.85, 0.06, 1.91]) {
    const g = new THREE.Group();
    g.position.set(x, 2.3, FRONT);
    g.add(new THREE.Mesh(ringGeo, gold));
    const dome = new THREE.Mesh(domeGeo, gold);
    dome.position.z = 0.04;
    g.add(dome);
    machine.add(g);
    buttons.push({ mesh: g, t0: -1 });
  }

  // Panel bawah yang sedikit menonjol, dengan celah emas.
  add(extrude(roundedRect(4.65, 1.16, 0.5, 0, 1.06), 0.1, 0.07), sageDark).position.z = FRONT;
  const slot = roundedRect(2.98, 0.44, 0.22, 0, 1.1);
  slot.holes.push(roundedHole(2.76, 0.3, 0.15, 0, 1.1));
  add(extrude(slot, 0.08, 0.035), gold).position.z = FRONT + 0.12;
  add(new THREE.PlaneGeometry(2.76, 0.3).translate(0, 1.1, 0), dark).position.z = FRONT + 0.09;

  // Dudukan tuas emas menempel di sisi kanan badan; batang krom pendek dan bola koral kecil berputar di porosnya.
  const SIDE = BW / 2;
  const plate = add(new RoundedBoxGeometry(0.16, 1.38, 1.0, 3, 0.06), gold);
  plate.position.set(SIDE + 0.06, 1.84, 0.1);
  const mount = add(new RoundedBoxGeometry(0.62, 1.2, 0.86, 4, 0.26), gold);
  mount.position.set(SIDE + 0.43, 1.92, 0.1);
  const face = add(new THREE.CylinderGeometry(0.24, 0.24, 0.05, 32).rotateZ(Math.PI / 2), gold);
  face.position.set(SIDE + 0.75, 1.95, 0.1);
  const foot = add(new RoundedBoxGeometry(0.4, 0.22, 0.7, 2, 0.08), gold);
  foot.position.set(SIDE + 0.3, 1.18, 0.1);
  const arm = new THREE.Group();
  arm.position.set(SIDE + 0.43, 2.2, 0.1);
  machine.add(arm);
  const rod = add(new THREE.CylinderGeometry(0.11, 0.11, 1.35, 24).translate(0, 0.62, 0), chrome, arm);
  const ball = add(new THREE.SphereGeometry(0.31, 40, 28).translate(0, 1.55, 0), coral, arm);
  const leverParts = [rod, ball, mount, face];

  // Kamera tetap, lurus dari depan dan sedikit dari atas.
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
  const target = new THREE.Vector3(0.38, 3.6, 0);
  camera.position.set(0.7, 4.2, 24);
  camera.lookAt(target);

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // muatkan mesin (lebar ~7.3, tinggi ~7.3) di kanvas
    const fitH = Math.max(8.0, 8.0 / camera.aspect);
    camera.position.z = fitH / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) + 1.3;
    camera.lookAt(target);
    camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  // ---------- gerak ----------
  let leverT0 = -1;
  let mode: "idle" | "spin" | "win" = "idle";
  let winT0 = 0;
  const clock = new THREE.Clock();
  const easeReel = (t: number) => 1 - Math.pow(1 - Math.pow(t, 1.4), 3);

  function frame() {
    const now = clock.getElapsedTime();
    // tuas: tarik ke depan 0.3 dtk, tahan, lalu memantul seperti pegas
    if (leverT0 >= 0) {
      const t = now - leverT0;
      let a = 0;
      if (t < 0.3) a = 1.25 * Math.pow(t / 0.3, 2);
      else if (t < 0.4) a = 1.25;
      else { const s = t - 0.4; a = 1.25 * Math.exp(-6.5 * s) * Math.cos(9 * s); if (s > 1.4) { a = 0; leverT0 = -1; } }
      arm.rotation.x = a;
    }
    // gulungan
    for (const r of reels) {
      if (!r.spinning) continue;
      const t = (now - r.t0) / r.dur;
      if (t < 1) r.angle = r.from + (r.to - r.from) * easeReel(t);
      else {
        const s = (now - r.t0) - r.dur;
        if (s < 0.32) r.angle = r.to + 0.06 * Math.sin((s / 0.32) * Math.PI) * (1 - s / 0.32);
        else { r.angle = r.to; r.spinning = false; r.onStop?.(); }
      }
      r.group.rotation.x = r.angle;
      fadeSymbols(r);
    }
    if (mode === "spin" && reels.every((r) => !r.spinning)) mode = "idle";
    // tombol: tekan lalu memantul
    for (const b of buttons) {
      if (b.t0 < 0) continue;
      const t = now - b.t0;
      b.mesh.position.z = FRONT - (t < 0.08 ? (t / 0.08) * 0.12 : 0.12 * Math.exp(-10 * (t - 0.08)) * Math.cos(14 * (t - 0.08)));
      if (t > 0.7) { b.mesh.position.z = FRONT; b.t0 = -1; }
    }
    // lampu berurutan
    bulbs.forEach((m, i) => {
      let v: number;
      if (mode === "win" && now - winT0 < 2.7) v = 0.4 + 2.2 * (0.5 + 0.5 * Math.cos((now - winT0) * Math.PI * 2 / 0.9));
      else {
        const speed = mode === "spin" ? 1.4 : 0.32;
        const p = (((now * speed - i / BULBS) % 1) + 1) % 1;
        v = 0.3 + 2.3 * Math.pow(Math.max(0, Math.cos(p * Math.PI * 2)), 10);
      }
      m.emissiveIntensity = v;
    });
    renderer.render(scene, camera);
  }
  renderer.setAnimationLoop(frame);

  // ketukan: tuas atau tombol
  const ray = new THREE.Raycaster();
  const ptr = new THREE.Vector2();
  function onPointer(e: PointerEvent) {
    if (opts.interactive === false) return;
    const rect = canvas.getBoundingClientRect();
    ptr.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    ray.setFromCamera(ptr, camera);
    const hit = ray.intersectObjects([...leverParts, ...buttons.map((b) => b.mesh)], true)[0];
    if (!hit) return;
    const b = buttons.find((x) => x.mesh === hit.object.parent);
    if (b) { b.t0 = clock.getElapsedTime(); return; }
    opts.onLever?.();
  }
  canvas.addEventListener("pointerdown", onPointer);

  return {
    spin(targets, fill, onStop) {
      const now = clock.getElapsedTime();
      mode = "spin";
      reels.forEach((r, i) => {
        // isi semua slot kecuali yang sedang tampil di depan; tujuan di sisi belakang
        const t = (r.front + SLOTS / 2) % SLOTS;
        for (let k = 0; k < SLOTS; k++) if (k !== r.front) setSym(r, k, k === t ? targets[i] : fill(i, k));
        const turns = 2 + i;
        r.from = r.angle;
        r.to = r.angle + turns * Math.PI * 2 + (SLOTS / 2) * STEP;
        r.t0 = now + 0.12;
        r.dur = 1.45 + i * 0.45;
        r.spinning = true;
        r.front = t;
        r.onStop = () => onStop?.(i);
      });
    },
    pull() { leverT0 = clock.getElapsedTime(); },
    win() { mode = "win"; winT0 = clock.getElapsedTime(); },
    dispose() {
      renderer.setAnimationLoop(null);
      canvas.removeEventListener("pointerdown", onPointer);
      ro.disconnect();
      own.forEach((g) => g.dispose());
      symbolCache.forEach((t) => t.dispose());
      heartTex.dispose();
      env.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
