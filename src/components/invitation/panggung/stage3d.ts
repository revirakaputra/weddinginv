// Panggung Cat Air versi 3D: tiga tirai kain sungguhan (lipatan dari bentuk 3D, kilau beludru),
// gapura dan cemara berlapis untuk paralaks, lalu sepasang merpati membawa kain bertanggal dari luar layar.
// Dipakai di atas versi 2D: bila WebGL tidak ada atau perangkat lemah, versi 2D tetap tampil.
import * as THREE from "three";

const MEDIA = "/themes/panggung-cat-air";
const W = 9, H = 16; // ukuran panggung (satuan dunia), rasio 9:16 seperti versi 2D
const SIDE_W = W * 0.44;
const OPEN_X = 0.3; // seberapa jauh tirai samping bergeser (dari lebarnya); sisanya tetap membingkai tepi layar

export type Panggung3D = {
  /** Membuka tiga tirai (kiri ke kiri, kanan ke kanan, tengah naik). */
  open: (done: () => void) => void;
  /** Merpati membawa kain dari luar layar ke tengah. */
  carry: () => void;
  dispose: () => void;
};

/** Perangkat yang sanggup menjalankan versi 3D dengan lancar. */
export function canRun3D() {
  if (typeof window === "undefined") return false;
  const nav = navigator as Navigator & { deviceMemory?: number };
  if ((nav.hardwareConcurrency ?? 8) <= 2 || (nav.deviceMemory ?? 8) <= 2) return false;
  try {
    const c = document.createElement("canvas");
    return !!c.getContext("webgl2");
  } catch {
    return false;
  }
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

export function createPanggung3D(canvas: HTMLCanvasElement, { start, date }: { start: "closed" | "open"; date?: string | null }): Panggung3D {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, Math.min(innerWidth, innerHeight) < 600 ? 1.75 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#e9dbc0");
  const camera = new THREE.PerspectiveCamera(32, 9 / 16, 0.1, 100);
  const disposables: { dispose(): void }[] = [renderer];
  const keep = <T extends { dispose(): void }>(d: T) => { disposables.push(d); return d; };
  const loader = new THREE.TextureLoader();
  const tex = (name: string, repeat?: [number, number]) => {
    const t = keep(loader.load(`${MEDIA}/${name}`, () => { if (!running) draw(); }));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    if (repeat) { t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.repeat.set(...repeat); }
    return t;
  };

  // ---------- Cahaya: lampu panggung hangat dari kiri atas, bayangan lembut ----------
  scene.add(new THREE.HemisphereLight("#fff3e6", "#5a2a22", 1.25));
  const key = new THREE.DirectionalLight("#fff1dc", 2.2);
  key.position.set(-6, 9, 12);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -7, right: 7, top: 10, bottom: -10, near: 1, far: 40 });
  key.shadow.radius = 6;
  key.shadow.bias = -0.0008;
  scene.add(key);
  const rim = new THREE.DirectionalLight("#ffb7a8", 0.6);
  rim.position.set(7, 4, 6);
  scene.add(rim);

  // ---------- Latar: gapura, lalu cemara sedikit di depannya (paralaks) ----------
  const flat = (map: THREE.Texture, w: number, h: number, z: number, x = 0, y = 0) => {
    const m = new THREE.Mesh(keep(new THREE.PlaneGeometry(w, h)), keep(new THREE.MeshStandardMaterial({ map, roughness: 1, transparent: true, alphaTest: 0.4 })));
    m.position.set(x, y, z);
    m.receiveShadow = true;
    scene.add(m);
    return m;
  };
  flat(tex("gapura.webp"), W * 1.08, H * 1.08, -1.6);
  const shrubH = H * 0.42 * 1.06, shrubW = shrubH * 0.2;
  const shrubY = -H * 1.08 / 2 + H * 1.08 * 0.186 + shrubH / 2;
  const shrubs = [-1, 1].map((s) => {
    const m = flat(tex("cemara.webp"), shrubW, shrubH, -1.25, s * (W * 1.08 / 2 - W * 1.08 * 0.185 - shrubW / 2), shrubY);
    if (s > 0) m.scale.x = -1;
    m.castShadow = true;
    return m;
  });

  // ---------- Kain: lipatan dibuat dari bentuk 3D, warnanya kain cat air dengan tekstur krayon ----------
  const fabricMap = tex("kain-3d.webp", [2, 3]);
  const velvet = () => keep(new THREE.MeshPhysicalMaterial({
    map: fabricMap, bumpMap: fabricMap, bumpScale: 0.6, color: "#ffffff", roughness: 0.78,
    sheen: 1, sheenColor: new THREE.Color("#ff9d93"), sheenRoughness: 0.45, side: THREE.DoubleSide,
  }));

  type Cloth = { mesh: THREE.Mesh; base: Float32Array; u: Float32Array; v: Float32Array };
  function cloth(w: number, h: number, sx: number, sy: number): Cloth {
    const g = keep(new THREE.PlaneGeometry(w, h, sx, sy));
    const pos = g.attributes.position;
    const u = new Float32Array(pos.count), v = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i++) { u[i] = pos.getX(i) / w + 0.5; v[i] = 0.5 - pos.getY(i) / h; } // v: 0 atas, 1 bawah
    const mesh = new THREE.Mesh(g, velvet());
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
    return { mesh, base: Float32Array.from(pos.array as Float32Array), u, v };
  }
  const fold = (x: number, phase: number, amp: number) =>
    amp * (Math.sin(x * 7.4 + phase) * 0.7 + Math.sin(x * 15.9 + phase * 1.7) * 0.22 + Math.sin(x * 3.1 + 1.3) * 0.25);

  const center = cloth(W * 1.06, H * 1.02, 140, 70);
  const sides = [-1, 1].map((s) => ({ s, ...cloth(SIDE_W, H * 1.02, 60, 70) }));

  // Lambrekin (lukisan) sedikit melengkung ke depan, selalu di atas.
  const valMap = tex("lambrekin.webp");
  const valGeo = keep(new THREE.PlaneGeometry(W * 1.08, W * 1.08 / 3, 40, 1));
  { const p = valGeo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, -Math.cos((p.getX(i) / W) * Math.PI) * 0.25); }
  const valance = new THREE.Mesh(valGeo, keep(new THREE.MeshStandardMaterial({ map: valMap, transparent: true, alphaTest: 0.35, roughness: 0.85, side: THREE.DoubleSide })));
  valance.position.set(0, H * 1.08 / 2 - W * 1.08 / 6, 0.9);
  valance.castShadow = true;
  scene.add(valance);

  // ---------- Merpati dan kain bertanggal ----------
  const carrier = new THREE.Group();
  scene.add(carrier);
  const bannerW = W * 0.82, bannerH = bannerW * 285 / 705;
  const bannerGeo = keep(new THREE.PlaneGeometry(bannerW, bannerH, 40, 12));
  const bannerBase = Float32Array.from(bannerGeo.attributes.position.array as Float32Array);
  const banner = new THREE.Mesh(bannerGeo, keep(new THREE.MeshStandardMaterial({ map: tex("kain.webp"), transparent: true, alphaTest: 0.3, roughness: 0.9, side: THREE.DoubleSide })));
  banner.castShadow = true;
  carrier.add(banner);
  if (date) {
    const c = document.createElement("canvas");
    c.width = 1024; c.height = 160;
    const t = keep(new THREE.CanvasTexture(c));
    t.colorSpace = THREE.SRGBColorSpace;
    const paint = () => {
      const ctx = c.getContext("2d")!;
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.fillStyle = "#4a3434";
      ctx.font = "500 96px 'Cormorant Garamond', Georgia, serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.letterSpacing = "18px";
      ctx.fillText(date, c.width / 2, c.height / 2);
      t.needsUpdate = true;
    };
    paint();
    document.fonts?.ready.then(paint);
    const label = new THREE.Mesh(keep(new THREE.PlaneGeometry(bannerW * 0.62, bannerW * 0.62 * 160 / 1024)), keep(new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })));
    label.position.set(0, -bannerH * 0.06, 0.06);
    carrier.add(label);
  }
  const doveMap = tex("merpati.webp");
  const doveW = bannerW * 0.31, doveH = doveW * 255 / 330;
  const doves = [-1, 1].map((s) => {
    const pivot = new THREE.Group();
    const m = new THREE.Mesh(keep(new THREE.PlaneGeometry(doveW, doveH)), keep(new THREE.MeshStandardMaterial({ map: doveMap, transparent: true, alphaTest: 0.35, roughness: 0.8, side: THREE.DoubleSide })));
    m.scale.x = -s;
    m.castShadow = true;
    m.position.y = doveH * 0.1;
    pivot.add(m);
    pivot.position.set(s * (bannerW / 2 + doveW * 0.12), bannerH * 0.42, 0.08);
    carrier.add(pivot);
    return { pivot, s };
  });
  // Bagian panggung yang terlihat di layar (dihitung ulang saat ukuran berubah).
  const view = { hw: W / 2, hh: H / 2 };
  let path = new THREE.CatmullRomCurve3([new THREE.Vector3(), new THREE.Vector3(1, 0, 0)]);
  function fitCarrier() {
    const scale = (view.hw * 2 * 0.82) / bannerW;
    carrier.scale.setScalar(scale);
    const restY = -view.hh + view.hh * 2 * 0.095 + (bannerH * scale) / 2;
    // Jalur terbang: dari luar layar kiri atas, melengkung turun, lalu masuk ke tengah.
    path = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-view.hw * 3.2, view.hh * 0.4, 1.6), new THREE.Vector3(-view.hw * 1.5, view.hh * 0.05, 1.2),
      new THREE.Vector3(-view.hw * 0.1, restY + 1.1, 0.7), new THREE.Vector3(0, restY, 0.6),
    ]);
  }

  // ---------- Keadaan & gerak ----------
  const state = { lift: start === "open" ? 1 : 0, slide: start === "open" ? 1 : 0, flight: -1, time: 0, liftVel: 0, slideVel: 0 };
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };

  function shapeCenter() {
    const { mesh, base, u, v } = center;
    const pos = mesh.geometry.attributes.position;
    const lift = ease(state.lift);
    for (let i = 0; i < pos.count; i++) {
      const x = base[i * 3], y0 = base[i * 3 + 1], vv = v[i];
      // Saat naik, bagian bawah terkumpul ke atas: lipatan lebih dalam dan kain sedikit menggembung.
      const gather = lift * (1 - vv * 0.35);
      const amp = 0.16 * (1 + 0.6 * lift) * (0.85 + 0.15 * Math.sin(u[i] * 9));
      const swing = Math.sin(vv * 5 - state.time * 2.2) * 0.05 * state.liftVel * vv;
      pos.setXYZ(i,
        x * (1 - 0.04 * gather) + Math.sin(state.time * 0.6 + vv * 3) * 0.02 * vv,
        y0 + lift * H * 1.05 - gather * vv * 1.2,
        fold(x, vv * 0.9, amp) + swing + Math.sin(state.time * 0.9 + x) * 0.02 * vv);
    }
    pos.needsUpdate = true;
    mesh.geometry.computeVertexNormals();
    mesh.position.z = 0.15;
    mesh.visible = state.lift < 0.999;
  }

  function shapeSides() {
    const slide = ease(state.slide);
    for (const { mesh, base, u, v, s } of sides) {
      const pos = mesh.geometry.attributes.position;
      const sideW = view.hw * 0.88; // 44% lebar layar, sama seperti versi 2D
      const outer = s * (view.hw + 0.08);
      const shift = slide * sideW * OPEN_X;
      const squeeze = 1 - 0.3 * slide; // tirai terlipat seperti akordeon saat digeser
      for (let i = 0; i < pos.count; i++) {
        const uu = u[i], vv = v[i]; // uu: 0 tepi luar .. 1 tepi dalam
        const along = s < 0 ? uu : 1 - uu;
        const tie = 1 - 0.26 * Math.sin(Math.PI * Math.min(1, vv * 1.05)) * (vv < 0.62 ? 1 : 1 - (vv - 0.62) * 0.9);
        const lag = state.slideVel * 0.5 * vv * vv; // ujung bawah tertinggal sedikit: kain terasa lentur
        const xw = outer - s * (along * sideW * tie * squeeze) + s * shift - s * lag;
        const amp = 0.2 * (1 + 0.9 * slide) * (0.6 + 0.4 * along);
        pos.setXYZ(i, xw, base[i * 3 + 1],
          fold(along * sideW * squeeze, 1.3 + vv * 0.6 + s, amp) + 0.45 + Math.sin(state.time * 0.8 + vv * 4 + s) * 0.02 * vv);
      }
      pos.needsUpdate = true;
      mesh.geometry.computeVertexNormals();
    }
  }

  function shapeCarrier() {
    if (state.flight < 0) { carrier.visible = false; return; }
    carrier.visible = true;
    const f = clamp01(state.flight);
    const k = ease(f);
    const p = path.getPointAt(k);
    const tan = path.getTangentAt(k);
    const bob = f >= 1 ? Math.sin(state.time * 1.6) * 0.12 : 0;
    carrier.position.set(p.x, p.y + bob, p.z);
    carrier.rotation.z = f < 1 ? Math.atan2(tan.y, tan.x) * 0.25 : Math.sin(state.time * 1.1) * 0.015;
    // Sayap mengepak cepat saat terbang, pelan saat melayang.
    const rate = f < 1 ? 14 : 5, depth = f < 1 ? 0.22 : 0.08;
    doves.forEach(({ pivot }, i) => {
      const flap = Math.sin(state.time * rate + i * 0.7);
      pivot.scale.y = 1 - depth * (flap * 0.5 + 0.5);
      pivot.rotation.z = flap * 0.06 * (i ? -1 : 1);
    });
    // Kain berkibar: gelombang yang mengecil setelah tiba.
    const pos = bannerGeo.attributes.position;
    const wind = f < 1 ? 1 : 0.25;
    for (let i = 0; i < pos.count; i++) {
      const x = bannerBase[i * 3], y = bannerBase[i * 3 + 1];
      const hang = (bannerH / 2 - y) / bannerH; // 0 atas .. 1 bawah
      pos.setZ(i, Math.sin(x * 1.3 - state.time * 6) * 0.12 * wind * hang + Math.sin(x * 2.7 + state.time * 3) * 0.04 * wind);
      pos.setX(i, x - (f < 1 ? 0.25 * hang * hang : 0));
    }
    pos.needsUpdate = true;
    bannerGeo.computeVertexNormals();
  }

  function draw() {
    shapeCenter();
    shapeSides();
    shapeCarrier();
    pointer.sx += (pointer.x - pointer.sx) * 0.05;
    pointer.sy += (pointer.y - pointer.sy) * 0.05;
    camera.position.x = pointer.sx * 0.35;
    camera.position.y = pointer.sy * 0.25;
    camera.lookAt(pointer.sx * 0.1, pointer.sy * 0.08, 0);
    shrubs.forEach((m, i) => { m.rotation.z = Math.sin(state.time * 0.7 + i * 2) * 0.008; });
    renderer.render(scene, camera);
  }

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Seperti object-fit: cover untuk panggung 9:16 di bidang z = 0.
    const fov = THREE.MathUtils.degToRad(camera.fov);
    const distH = (H / 2) / Math.tan(fov / 2), distW = (W / 2) / (Math.tan(fov / 2) * camera.aspect);
    camera.position.z = Math.min(distH, distW) * 0.98;
    camera.updateProjectionMatrix();
    view.hh = camera.position.z * Math.tan(fov / 2);
    view.hw = view.hh * camera.aspect;
    fitCarrier();
    // Lambrekin selebar layar, menempel di tepi atas.
    const vs = (view.hw * 2 * 1.02) / (W * 1.08);
    valance.scale.setScalar(vs);
    valance.position.y = view.hh - (W * 1.08 / 3) * vs / 2 + 0.05;
    if (!running) draw();
  }

  // Animasi berjalan dengan jam sendiri supaya durasinya sama di perangkat cepat maupun lambat.
  type Tween = { from: number; to: number; at: number; dur: number; key: "lift" | "slide" | "flight"; done?: () => void };
  let tweens: Tween[] = [];
  let raf = 0, running = false, last = 0;
  function loop(now: number) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    state.time += dt;
    const prev = { lift: state.lift, slide: state.slide };
    tweens = tweens.filter((tw) => {
      const p = clamp01((state.time - tw.at) / tw.dur);
      if (state.time < tw.at) return true;
      state[tw.key] = tw.from + (tw.to - tw.from) * p;
      if (p >= 1) { tw.done?.(); return false; }
      return true;
    });
    // Kecepatan dipakai untuk kelenturan kain (ujung bawah tertinggal lalu menyusul).
    state.liftVel += ((state.lift - prev.lift) / Math.max(dt, 1e-3) - state.liftVel) * 0.15;
    state.slideVel += ((state.slide - prev.slide) / Math.max(dt, 1e-3) - state.slideVel) * 0.12;
    draw();
  }
  function setRunning(on: boolean) {
    if (on === running) return;
    running = on;
    cancelAnimationFrame(raf);
    if (on) { last = performance.now(); raf = requestAnimationFrame(loop); }
  }
  const sizes = new ResizeObserver(resize);
  sizes.observe(canvas);
  // Gerak tetap berjalan selama pembukaan berlangsung, walau browser sempat melaporkan kanvas tidak terlihat.
  const visibility = new IntersectionObserver(([e]) => setRunning(e.isIntersecting || tweens.length > 0));
  visibility.observe(canvas);
  const move = (e: PointerEvent) => { pointer.x = (e.clientX / innerWidth) * 2 - 1; pointer.y = 1 - (e.clientY / innerHeight) * 2; };
  addEventListener("pointermove", move, { passive: true });
  resize();

  return {
    open(done) {
      const t = state.time;
      let finished = false;
      const finish = () => { if (finished) return; finished = true; clearTimeout(guard); done(); };
      // Pengaman: bila browser menahan animasi (tab di belakang, perangkat sibuk), pembukaan tetap selesai.
      const guard = setTimeout(() => { tweens = []; state.slide = state.lift = 1; draw(); finish(); }, 3200);
      tweens.push({ key: "slide", from: state.slide, to: 1, at: t + 0.15, dur: 1.5 });
      tweens.push({ key: "lift", from: state.lift, to: 1, at: t + 0.3, dur: 1.9, done: finish });
      setRunning(true);
    },
    carry() {
      if (state.flight >= 0) return;
      state.flight = 0;
      tweens.push({ key: "flight", from: 0, to: 1, at: state.time, dur: 2.6 });
    },
    dispose() {
      setRunning(false);
      sizes.disconnect();
      visibility.disconnect();
      removeEventListener("pointermove", move);
      disposables.reverse().forEach((d) => d.dispose());
    },
  };
}
