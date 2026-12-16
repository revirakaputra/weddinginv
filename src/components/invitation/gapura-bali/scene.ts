// Adegan 3D "Gapura Bali": candi bentar terbelah, lalu kamera berjalan di antara penjor menuju meru,
// sawah terasering, dan Gunung Agung. Semua bentuk dibuat dari kode, tanpa berkas gambar.
import * as THREE from "three";
import gsap from "gsap";
import type { StageScene } from "../taman-kertas/PaperStage";
import { box, canvasTexture, merge, random, tint } from "../taman-kertas/kit";

const START_Z = 10;
const END_Z = -8;
const GROUND = -2.2;

/** Segitiga melengkung khas sudut candi (simbar). */
function antefix(s: number) {
  const shape = new THREE.Shape();
  shape.moveTo(-0.5, 0);
  shape.bezierCurveTo(-0.5, 0.45, -0.1, 0.55, 0.12, 1.1);
  shape.bezierCurveTo(0.3, 0.75, 0.5, 0.5, 0.5, 0);
  shape.closePath();
  return new THREE.ExtrudeGeometry(shape, { depth: 0.25, bevelEnabled: false, curveSegments: 5 }).translate(0, 0, -0.12).scale(s, s, s);
}

const brickTexture = () => canvasTexture(256, 256, (ctx) => {
  const rnd = random(9);
  ctx.fillStyle = "#8f3c28";
  ctx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 16; row++) for (let col = -1; col < 5; col++) {
    ctx.fillStyle = `hsl(${11 + rnd() * 7} ${52 + rnd() * 10}% ${43 + rnd() * 9}%)`;
    ctx.fillRect(col * 64 + (row % 2) * 32 + 1, row * 16 + 1, 62, 14);
  }
});
const stoneTexture = () => canvasTexture(256, 256, (ctx) => {
  const rnd = random(4);
  ctx.fillStyle = "#cfc4ae";
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) {
    ctx.fillStyle = rnd() > 0.5 ? "#fff8e61f" : "#5c523f1c";
    ctx.fillRect(rnd() * 256, rnd() * 256, 1 + rnd() * 5, 1 + rnd() * 3);
  }
});
const polengTexture = () => canvasTexture(64, 64, (ctx) => {
  ctx.fillStyle = "#f7f1e4";
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = "#25201f";
  ctx.fillRect(0, 0, 32, 32);
  ctx.fillRect(32, 32, 32, 32);
  ctx.fillStyle = "#8c8580";
  ctx.fillRect(32, 0, 32, 32);
});
/** Panel ukiran patra: sulur simetris keemasan. */
const carvingTexture = () => canvasTexture(256, 256, (ctx) => {
  ctx.fillStyle = "#7c2d20";
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = ctx.fillStyle = "#e9b95a";
  ctx.lineCap = "round";
  ctx.lineWidth = 7;
  ctx.strokeRect(12, 12, 232, 232);
  for (const s of [-1, 1]) for (const v of [-1, 1]) {
    ctx.save();
    ctx.translate(128, 128);
    ctx.scale(s, v);
    for (const [x, y, r] of [[38, 40, 26], [76, 74, 19], [80, 24, 15], [30, 86, 14]]) {
      ctx.lineWidth = r / 3.4;
      ctx.beginPath();
      for (let a = 0; a < 9; a += 0.2) ctx.lineTo(x + Math.cos(a) * r * (1 - a / 10), y + Math.sin(a) * r * (1 - a / 10));
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(x + r * 0.9, y + r * 0.9, r * 0.5, r * 0.22, 0.8, 0, 7);
      ctx.fill();
    }
    ctx.restore();
  }
  for (let k = 0; k < 8; k++) {
    ctx.save();
    ctx.translate(128, 128);
    ctx.rotate((k * Math.PI) / 4);
    ctx.beginPath();
    ctx.ellipse(18, 0, 14, 7, 0, 0, 7);
    ctx.fill();
    ctx.restore();
  }
}, false);
const softTexture = () => canvasTexture(128, 128, (ctx) => {
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  [[0, "ff"], [0.3, "8a"], [0.65, "26"], [1, "00"]].forEach(([at, a]) => g.addColorStop(at as number, `#ffffff${a}`));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
}, false);
const skyTexture = () => canvasTexture(16, 512, (ctx) => {
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  [[0, "#17526b"], [0.4, "#2f7f8c"], [0.66, "#7fb6a9"], [0.84, "#f3cf94"], [1, "#ffb877"]].forEach(([at, c]) => g.addColorStop(at as number, c as string));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 16, 512);
}, false);

function palmGeometry() {
  const parts: THREE.BufferGeometry[] = [];
  const bend = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.1, 2.4, 0), new THREE.Vector3(0.65, 4.4, 0));
  parts.push(tint(new THREE.TubeGeometry(bend, 10, 0.085, 6).toNonIndexed(), (_, y) => new THREE.Color("#6b4a35").lerp(new THREE.Color("#a98862"), y / 4.4)));
  const green = new THREE.Color("#2f6b3c"), tip = new THREE.Color("#8fae4b");
  for (let f = 0; f < 11; f++) {
    const a = (f / 11) * Math.PI * 2 + (f % 2) * 0.2, lift = 0.75 - (f % 3) * 0.35;
    const pos: number[] = [], col: number[] = [];
    const at = (t: number) => new THREE.Vector3(t * 1.95, lift * t * 1.3 - t * t * 1.55, 0);
    for (let i = 0; i < 15; i++) {
      const t = 0.06 + (i / 15) * 0.94, p = at(t), q = at(Math.min(1, t + 0.05));
      const l = 0.62 * Math.sin(Math.PI * Math.min(1, 0.18 + t * 0.78));
      for (const s of [-1, 1]) {
        pos.push(p.x, p.y, 0, q.x, q.y, 0, p.x + 0.26, p.y - l * 0.42, s * l);
        for (const c of [green, green, tip]) col.push(c.r, c.g, c.b);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
    g.computeVertexNormals();
    parts.push(g.rotateY(a).translate(0.65, 4.38, 0));
  }
  return merge(parts);
}

/** Bunga kamboja lima kelopak, menghadap +z. */
function frangipani() {
  const white = new THREE.Color("#fffaf0"), gold = new THREE.Color("#f6b52e"), pink = new THREE.Color("#f7c3b4");
  return merge(Array.from({ length: 5 }, (_, i) => {
    const g = new THREE.PlaneGeometry(1, 1, 4, 5);
    const p = g.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const v = p.getY(k) + 0.5, u = p.getX(k);
      p.setXYZ(k, u * 0.36 * Math.sin(Math.PI * (0.1 + v * 0.8)) ** 0.7 + v * 0.05, v * 0.5, 0.03 + v * v * 0.1 + u * 0.08);
    }
    g.computeVertexNormals();
    tint(g, (_, y) => (y < 0.2 ? gold.clone().lerp(white, y / 0.2) : white.clone().lerp(pink, (y - 0.2) * 1.2)));
    return g.rotateZ((i / 5) * Math.PI * 2);
  }));
}
function leafBunch() {
  const base = new THREE.Color("#1f5a38"), tip = new THREE.Color("#6fa84e");
  return merge(Array.from({ length: 7 }, (_, i) => {
    const g = new THREE.PlaneGeometry(1, 1, 2, 6);
    const p = g.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const v = p.getY(k) + 0.5, u = p.getX(k);
      p.setXYZ(k, u * 0.3 * Math.sin(Math.PI * (0.06 + v * 0.92)), v * 0.95, Math.abs(u) * 0.12 - v * v * 0.35);
    }
    g.computeVertexNormals();
    tint(g, (_, y) => base.clone().lerp(tip, y));
    return g.rotateX(0.25 + (i % 3) * 0.2).rotateY((i / 7) * Math.PI * 2);
  }));
}

export function createBaliGate(canvas: HTMLCanvasElement, reduced: boolean): StageScene {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  const small = Math.min(innerWidth, innerHeight) < 600;
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.75 : 2));
  renderer.shadowMap.enabled = true;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#17526b");
  scene.fog = new THREE.Fog("#f2d3a0", 16, 78);
  const camera = new THREE.PerspectiveCamera(45, 1, 0.05, 140);
  const rnd = random(52);
  const disposables: { dispose(): void }[] = [renderer];
  const keep = <T extends { dispose(): void }>(d: T) => { disposables.push(d); return d; };
  const dummy = new THREE.Object3D();

  const matte = (options: THREE.MeshStandardMaterialParameters) => keep(new THREE.MeshStandardMaterial({ roughness: 0.92, side: THREE.DoubleSide, ...options }));
  const flat = (options: THREE.MeshBasicMaterialParameters) => keep(new THREE.MeshBasicMaterial({ fog: false, ...options }));
  function add(geometry: THREE.BufferGeometry, material: THREE.Material, parent: THREE.Object3D = scene, x = 0, y = 0, z = 0) {
    const mesh = new THREE.Mesh(keep(geometry), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  function instances(geometry: THREE.BufferGeometry, material: THREE.Material, matrices: THREE.Matrix4[], cast = true) {
    const mesh = new THREE.InstancedMesh(keep(geometry), material, matrices.length);
    matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.frustumCulled = false;
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    scene.add(mesh);
    keep(mesh);
    return mesh;
  }
  function matrix(x: number, y: number, z: number, s: number, ry = 0, rx = 0, rz = 0) {
    dummy.position.set(x, y, z);
    dummy.rotation.set(rx, ry, rz);
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    return dummy.matrix.clone();
  }

  scene.add(new THREE.HemisphereLight("#fff3de", "#7d9468", 2.1));
  const sun = new THREE.DirectionalLight("#ffdba6", 2.7);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 50 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);

  const brick = matte({ map: keep(brickTexture()) });
  const stone = matte({ map: keep(stoneTexture()) });
  const gold = matte({ color: "#e8ad3c", roughness: 0.5, metalness: 0.25 });
  const thatch = matte({ color: "#3a3230" });
  const wood = matte({ color: "#8a4a2c" });
  const soft = keep(softTexture());

  // --- Langit, matahari, Gunung Agung ---
  const sky = add(new THREE.PlaneGeometry(190, 70), flat({ map: keep(skyTexture()) }), scene, 0, 30, -100);
  sky.castShadow = false;
  const quad = keep(new THREE.PlaneGeometry(1, 1));
  function cloud(color: string, opacity: number, x: number, y: number, z: number, w: number, h: number) {
    const mesh = new THREE.Mesh(quad, flat({ map: soft, color, transparent: true, opacity, depthWrite: false }));
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, 1);
    scene.add(mesh);
    return mesh;
  }
  cloud("#ffdf9c", 0.95, -8.5, 6.5, -98, 40, 40);
  add(new THREE.CircleGeometry(2.5, 48), flat({ color: "#fff2c9" }), scene, -8.5, 6.5, -97).castShadow = false;
  function ridge(z: number, color: string, height: (x: number) => number) {
    const shape = new THREE.Shape();
    shape.moveTo(-80, -12);
    for (let x = -80; x <= 80; x += 0.5) shape.lineTo(x, GROUND + height(x));
    shape.lineTo(80, -12);
    add(new THREE.ShapeGeometry(shape), flat({ color }), scene, 0, 0, z).castShadow = false;
  }
  const wave = (x: number, s: number) => Math.sin(x * 0.35 + s) + Math.sin(x * 0.9 + s * 2.3) * 0.35;
  ridge(-90, "#8fa9a3", (x) => 2 + 15.5 * Math.exp(-((Math.abs(x - 5.5) / 13) ** 1.15)) + 7 * Math.exp(-Math.abs(x + 34) / 11) + wave(x, 1) * 0.3);
  ridge(-72, "#76a089", (x) => 3.1 + wave(x * 0.6, 2) * 0.9);
  ridge(-58, "#5f9270", (x) => 1.9 + Math.abs(x) * 0.05 + wave(x * 0.8, 5) * 0.6);
  const mists = [cloud("#fff0d0", 0.65, -9, 1.2, -70, 46, 5), cloud("#fff0d0", 0.6, 13, 0.7, -56, 44, 4.5), cloud("#ffffff", 0.5, 11, 12.5, -88, 20, 2.6), cloud("#ffffff", 0.4, -15, 16, -89, 22, 2.4)].map((mesh) => ({ mesh, x: mesh.position.x }));

  // --- Candi bentar ---
  const gate = new THREE.Group();
  scene.add(gate);
  const bricks: THREE.BufferGeometry[] = [], stones: THREE.BufferGeometry[] = [], golds: THREE.BufferGeometry[] = [];
  let y = GROUND;
  // [lebar, tinggi, tebal, batu?]: sisi dalam setiap undakan rata di x = 0.
  const steps: [number, number, number, boolean][] = [
    [1.66, 0.26, 1.3, true], [1.52, 0.16, 1.16, false], [1.58, 0.09, 1.22, true], [1.3, 1.02, 0.96, false], [1.4, 0.08, 1.06, true], [1.5, 0.1, 1.16, true],
    [1.12, 0.36, 0.84, false], [1.26, 0.09, 0.96, true], [0.94, 0.34, 0.72, false], [1.06, 0.08, 0.84, true], [0.76, 0.32, 0.6, false], [0.87, 0.07, 0.7, true],
    [0.57, 0.3, 0.48, false], [0.67, 0.06, 0.57, true], [0.38, 0.28, 0.36, false], [0.46, 0.05, 0.43, true], [0.2, 0.26, 0.24, true],
  ];
  steps.forEach(([w, h, d, isStone], i) => {
    (isStone ? stones : bricks).push(box(w, h, d, w / 2, y + h / 2, 0));
    y += h;
    if (isStone && i > 4 && i < 15) {
      const s = 0.19 + w * 0.09;
      for (const z of [-d / 2 + 0.06, d / 2 - 0.06]) stones.push(antefix(s).translate(w - s * 0.42, y, z));
      golds.push(antefix(s * 0.62).translate(w * 0.45, y, d / 2 - 0.02));
    }
  });
  golds.push(new THREE.ConeGeometry(0.1, 0.34, 10).translate(0.1, y + 0.17, 0));
  for (const x of [0.1, 1.2]) stones.push(box(0.15, 1.02, 0.08, x, GROUND + 1.02, 0.5));
  const halfBrick = keep(merge(bricks)), halfStone = keep(merge(stones)), halfGold = keep(merge(golds));
  const carved = matte({ map: keep(carvingTexture()), roughness: 0.7 });
  const poleng = matte({ map: keep(polengTexture()) });
  const halves = [-1, 1].map((side) => {
    const half = new THREE.Group();
    half.scale.set(side * 0.94, 1.16, 1);
    half.position.y = -GROUND * 0.16; // Kaki gapura tetap di tanah.
    for (const [g, m] of [[halfBrick, brick], [halfStone, stone], [halfGold, gold]] as const) {
      const mesh = new THREE.Mesh(g, m);
      mesh.castShadow = mesh.receiveShadow = true;
      half.add(mesh);
    }
    add(new THREE.PlaneGeometry(0.82, 0.82), carved, half, 0.65, GROUND + 1.02, 0.487);
    const cloth = box(1.56, 0.2, 1.2, 0.78, GROUND + 0.34, 0);
    const uv = cloth.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 4.5, uv.getY(i) * 4.5);
    add(cloth, poleng, half);
    gate.add(half);
    return { half, side };
  });
  // Tembok penyengker di kiri dan kanan
  const wallBrick: THREE.BufferGeometry[] = [], wallStone: THREE.BufferGeometry[] = [];
  for (const s of [-1, 1]) {
    wallBrick.push(box(13, 1.05, 0.4, s * 10.2, GROUND + 0.6, -0.6));
    wallStone.push(box(13, 0.14, 0.56, s * 10.2, GROUND + 1.19, -0.6), box(13, 0.16, 0.54, s * 10.2, GROUND + 0.08, -0.6));
    for (let i = 0; i < 4; i++) {
      const x = s * (4 + i * 3.2);
      wallBrick.push(box(0.5, 1.4, 0.56, x, GROUND + 0.7, -0.6));
      wallStone.push(box(0.66, 0.12, 0.7, x, GROUND + 1.46, -0.6), antefix(0.42).translate(x, GROUND + 1.52, -0.6));
    }
  }
  add(merge(wallBrick), brick, gate);
  add(merge(wallStone), stone, gate);

  // --- Tanah dan jalan batu ---
  const ground = add(new THREE.PlaneGeometry(90, 110).rotateX(-Math.PI / 2), matte({ color: "#86a552" }), scene, 0, GROUND - 0.02, -38);
  ground.castShadow = false;
  const slabs: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 46; i++) {
    const z = 6 - i * 0.62, split = (rnd() - 0.5) * 0.5;
    slabs.push(box(0.83 + split, 0.07, 0.56, -0.43 + split / 2, GROUND + 0.02, z), box(0.83 - split, 0.07, 0.56, 0.43 + split / 2, GROUND + 0.02, z));
  }
  for (const s of [-1, 1]) slabs.push(box(0.14, 0.13, 29, s * 0.98, GROUND + 0.05, -8));
  add(merge(slabs), stone);

  // --- Sawah terasering ---
  const greens = ["#7fae45", "#92bb4d", "#6a9f43", "#a5c455", "#78a947"].map((color) => matte({ color }));
  const soil = matte({ color: "#6f6a3c" });
  const water = matte({ color: "#bfe0d6", roughness: 0.25, emissive: "#6fa7a0", emissiveIntensity: 0.35 });
  const tufts: THREE.Matrix4[] = [];
  for (const s of [-1, 1]) for (let k = 0; k < 9; k++) {
    const edge = (z: number) => 2.9 + k * 1.25 + Math.sin(z * 0.23 + k * 0.5 + s) * 0.85 + Math.sin(z * 0.61 + k) * 0.25;
    const h = 0.34, top = GROUND + (k + 1) * h;
    const shape = new THREE.Shape();
    shape.moveTo(s * 46, 9);
    shape.lineTo(s * 46, 52);
    for (let z = 52; z >= 9; z -= 0.5) shape.lineTo(s * edge(z), z);
    shape.closePath();
    const g = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false });
    g.rotateX(-Math.PI / 2); // bentuk (x, z) menjadi lantai; z menjauhi kamera
    const mesh = new THREE.Mesh(keep(g), [k % 4 === 1 ? water : greens[k % 5], soil]);
    mesh.position.y = top - h;
    mesh.receiveShadow = true;
    scene.add(mesh);
    if (k < 6) for (let i = 0; i < (small ? 60 : 110); i++) {
      const z = 10.5 + rnd() ** 1.4 * 20;
      for (const row of [0.14, 0.42, 0.7]) tufts.push(matrix(s * (edge(z) + row + rnd() * 0.06), top, -z, 0.7 + rnd() * 0.5, rnd() * 6.3));
    }
  }
  const blades = merge(Array.from({ length: 5 }, (_, i) => new THREE.ConeGeometry(0.018, 0.34, 3).translate(0, 0.17, 0).rotateZ((i - 2) * 0.2).rotateY(i * 1.3)));
  tint(blades, (_, by) => new THREE.Color("#5d9138").lerp(new THREE.Color("#d8de73"), Math.min(1, by / 0.34)));
  instances(blades, matte({ vertexColors: true }), tufts, false);

  // --- Meru ---
  function meru(tiers: number, x: number, z: number, s: number) {
    const g = new THREE.Group();
    g.position.set(x, GROUND, z);
    g.scale.setScalar(s);
    scene.add(g);
    add(merge([box(2.9, 0.3, 2.9, 0, 0.15, 0), box(2.3, 0.22, 2.3, 0, 0.66, 0), box(0.9, 0.16, 0.5, 0, 0.1, 1.62), box(0.9, 0.34, 0.3, 0, 0.18, 1.46)]), stone, g);
    add(merge([box(2.5, 0.3, 2.5, 0, 0.42, 0), box(1.25, 0.95, 1.25, 0, 1.2, 0)]), brick, g);
    add(new THREE.PlaneGeometry(0.52, 0.8), carved, g, 0, 1.14, 0.64);
    const pillars: THREE.BufferGeometry[] = [], roofs: THREE.BufferGeometry[] = [], trims: THREE.BufferGeometry[] = [];
    for (const px of [-0.92, 0.92]) for (const pz of [-0.92, 0.92]) pillars.push(new THREE.CylinderGeometry(0.05, 0.06, 1.05, 8).translate(px, 1.27, pz));
    let ry = 1.78, w = 1.5;
    for (let i = 0; i < tiers; i++) {
      const r = w * Math.SQRT2, h = 0.5 - i * 0.02;
      roofs.push(new THREE.CylinderGeometry(r * 0.4, r * 0.97, h, 4).rotateY(Math.PI / 4).translate(0, ry + h / 2 + 0.06, 0), new THREE.CylinderGeometry(r * 0.97, r, 0.09, 4).rotateY(Math.PI / 4).translate(0, ry + 0.03, 0));
      trims.push(box(w * 1.94, 0.045, w * 1.94, 0, ry - 0.04, 0));
      for (const a of [-1, 1]) for (const b of [-1, 1]) trims.push(new THREE.ConeGeometry(0.045, 0.2, 5).translate(a * w * 0.97, ry + 0.13, b * w * 0.97));
      const next = w * 0.82;
      pillars.push(box(next * 0.75, 0.3, next * 0.75, 0, ry + h + 0.14, 0));
      ry += h + 0.3;
      w = next;
    }
    trims.push(new THREE.ConeGeometry(0.13, 0.5, 10).translate(0, ry + 0.06, 0), new THREE.SphereGeometry(0.12, 12, 10).translate(0, ry - 0.16, 0));
    const roof = merge(roofs);
    roof.computeVertexNormals();
    add(merge(pillars), wood, g);
    add(roof, thatch, g);
    add(merge(trims), gold, g);
  }
  meru(5, 0, -23.5, 0.86);
  meru(3, -3.7, -27, 0.72);
  meru(3, 3.7, -27, 0.72);

  // --- Tedung (payung) di tepi jalan dan di depan gapura ---
  const canopy = keep(new THREE.ConeGeometry(0.52, 0.26, 20, 1, true));
  const skirt = keep(new THREE.CylinderGeometry(0.52, 0.5, 0.17, 20, 1, true));
  const fringe = keep(merge(Array.from({ length: 20 }, (_, i) => new THREE.ConeGeometry(0.018, 0.1, 4).rotateX(Math.PI).translate(Math.cos((i / 20) * 6.283) * 0.5, 0, Math.sin((i / 20) * 6.283) * 0.5))));
  const pole = keep(new THREE.CylinderGeometry(0.02, 0.024, 1.95, 7));
  const knob = keep(new THREE.ConeGeometry(0.045, 0.2, 8));
  const yellow = matte({ color: "#f5bd2d" }), white = matte({ color: "#fff8ea" }), red = matte({ color: "#b8322a" });
  function tedung(x: number, z: number, main: THREE.Material, second: THREE.Material, s = 1, parent: THREE.Object3D = scene) {
    const g = new THREE.Group();
    g.position.set(x, GROUND, z);
    g.scale.setScalar(s);
    parent.add(g);
    for (const [geometry, material, at] of [[pole, wood, 0.97], [canopy, main, 2.0], [skirt, second, 1.79], [fringe, gold, 1.66], [knob, gold, 2.2]] as const) {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.y = at;
      mesh.castShadow = true;
      g.add(mesh);
    }
  }
  for (const s of [-1, 1]) {
    tedung(s * 1.95, 1.1, yellow, white, 0.95, gate);
    for (let i = 0; i < 4; i++) tedung(s * 1.3, -12.6 - i * 2.4, i % 2 ? white : yellow, i % 2 ? red : white, 0.72);
  }

  // --- Penjor: bambu melengkung dengan janur dan sampian ---
  const bend = new THREE.CatmullRomCurve3([[0, 0], [0.02, 1.8], [0.08, 3.4], [0.3, 4.6], [0.8, 5.25], [1.35, 5.2], [1.68, 4.75]].map(([x, py]) => new THREE.Vector3(x, py, 0)));
  const bamboo = keep(tint(new THREE.TubeGeometry(bend, 40, 0.04, 6), (_, py) => new THREE.Color("#c9a548").lerp(new THREE.Color("#e8d583"), py / 5.3)));
  const strips: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 46; i++) {
    const t = 0.2 + (i / 46) * 0.79, p = bend.getPoint(t);
    const length = 0.3 + (i % 3) * 0.1;
    const strip = new THREE.PlaneGeometry(0.055, length, 1, 3).translate(0, -length / 2, 0).rotateZ((i % 2 ? 1 : -1) * 0.45).rotateY(i * 1.1);
    strips.push(tint(strip, (_, py) => new THREE.Color("#f6e79a").lerp(new THREE.Color(i % 4 ? "#b9c454" : "#f2b233"), Math.min(1, -py / length))).translate(p.x, p.y, p.z));
  }
  const end = bend.getPoint(1);
  const rings: [number, number, number, string][] = [[0.15, 0.05, 0.12, "#fff3c4"], [0.34, 0.19, 0.1, "#f2b233"], [0.5, 0.12, 0.13, "#c43a2c"], [0.68, 0.23, 0.1, "#fff3c4"], [0.86, 0.14, 0.14, "#f2b233"]];
  strips.push(tint(new THREE.CylinderGeometry(0.008, 0.008, 1.1, 4).translate(end.x, end.y - 0.55, 0), () => new THREE.Color("#d9b04a")));
  for (const [down, r, h, color] of rings) strips.push(tint(new THREE.ConeGeometry(r, h, 10, 1, true).translate(end.x, end.y - down, 0), () => new THREE.Color(color)));
  for (let i = 0; i < 9; i++) strips.push(tint(new THREE.PlaneGeometry(0.04, 0.42).translate(0, -0.21, 0).rotateX(0.2).rotateY((i / 9) * 6.283).translate(end.x, end.y - 0.92, 0), () => new THREE.Color(i % 2 ? "#f6e79a" : "#d3cb62")));
  const janur = keep(merge(strips));
  const colored = matte({ vertexColors: true });
  const penjors = [-13.2, -16.2, -19.2].flatMap((z, i) => [-1, 1].map((s) => {
    const g = new THREE.Group();
    g.position.set(s * (2.0 + i * 0.06), GROUND, z);
    g.scale.set(-s * 0.86, 0.86, 0.86); // Ujungnya melengkung ke arah jalan.
    for (const geometry of [bamboo, janur]) {
      const mesh = new THREE.Mesh(geometry, colored);
      mesh.castShadow = true;
      g.add(mesh);
    }
    scene.add(g);
    return { g, a: i * 1.7 + s };
  }));

  // --- Pohon kelapa, semak, dan bunga kamboja ---
  const palms: THREE.Matrix4[] = [];
  for (const [x, py, z, s, r] of [[-3.1, 0, -3.4, 1, 2.6], [3.3, 0, -4, 1.08, 0.4], [-5.6, 0, -2.6, 1.15, 1], [6, 0, -3, 1.2, 5], [-5.2, 0.9, -22, 1, 3.4], [5.6, 1, -20.5, 1.05, 0.2], [-8, 1.6, -27, 1.2, 2], [8.6, 1.6, -26, 1.15, 5], [-11.5, 2.4, -31, 1.3, 4], [12, 2.4, -30, 1.3, 1], [-6.4, 1, -35, 1.1, 1], [6.8, 1, -36, 1.15, 3], [-15, 2.7, -24, 1.3, 3], [15.6, 2.7, -25, 1.3, 0]]) palms.push(matrix(x, GROUND + py, z, s, r));
  instances(palmGeometry(), matte({ vertexColors: true, emissive: "#39591f", emissiveIntensity: 0.55 }), palms);
  const bushes: THREE.Matrix4[] = [], flowers: THREE.Matrix4[] = [];
  const plant = (x: number, py: number, z: number, s: number) => {
    bushes.push(matrix(x, py, z, s, rnd() * 6.3));
    for (let i = 0; i < 2; i++) flowers.push(matrix(x + (rnd() - 0.5) * 0.6 * s, py + (0.5 + rnd() * 0.5) * s, z + (0.15 + rnd() * 0.3) * s, 0.34 + rnd() * 0.22, (rnd() - 0.5) * 0.7, -0.35 + (rnd() - 0.5) * 0.4, rnd() * 6.3));
  };
  for (const s of [-1, 1]) {
    for (let i = 0; i < 12; i++) plant(s * (1.85 + i * 0.62 + rnd() * 0.3), GROUND - 0.05, 0.1 + rnd() * 0.7, 0.62 + rnd() * 0.4);
    for (let i = 0; i < (small ? 16 : 34); i++) plant(s * (1.2 + rnd() * (small ? 1.8 : 6)), GROUND - 0.08, -10.6 - rnd() * 1.6, 0.5 + rnd() * 0.38);
    for (let i = 0; i < 12; i++) plant(s * (1.75 + rnd() * 0.8), GROUND - 0.05, -13 - i * 0.85, 0.34 + rnd() * 0.22);
  }
  instances(leafBunch(), colored, bushes);
  const flower = keep(frangipani());
  instances(flower, colored, flowers, false);
  const flakes = Array.from({ length: small ? 22 : 40 }, () => ({ x: (rnd() - 0.5) * 8, y: rnd() * 7, z: -11 - rnd() * 8, v: 0.18 + rnd() * 0.2, a: rnd() * 6.3 }));
  const drift = new THREE.InstancedMesh(flower, colored, flakes.length);
  drift.frustumCulled = false;
  keep(drift);
  scene.add(drift);

  const state = { part: 0, travel: 0, scroll: 0 };
  let closedZ = START_Z;
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };

  function pose(time: number) {
    const z = THREE.MathUtils.lerp(closedZ, END_Z, state.travel) - state.scroll * 3.2;
    gate.visible = z > -1.5;
    for (const { half, side } of halves) {
      half.position.x = side * state.part * 1.75;
      half.position.z = state.part * 0.2;
      half.rotation.y = -side * state.part * 0.22;
    }
    for (const { g, a } of penjors) g.rotation.z = reduced ? 0 : Math.sin(time * 0.8 + a) * 0.018;
    mists.forEach(({ mesh, x }, i) => { mesh.position.x = x + Math.sin(time * 0.06 + i * 2) * 2; });
    flakes.forEach((f, i) => {
      dummy.position.set(f.x + Math.sin(time * 0.5 + f.a) * 0.5, 4 - ((f.y + time * f.v) % 7), f.z);
      dummy.rotation.set(time * 0.6 + f.a, f.a + time * 0.4, f.a);
      dummy.scale.setScalar(0.26);
      dummy.updateMatrix();
      drift.setMatrixAt(i, dummy.matrix);
    });
    drift.instanceMatrix.needsUpdate = true;

    pointer.sx += (pointer.x - pointer.sx) * 0.04;
    pointer.sy += (pointer.y - pointer.sy) * 0.04;
    const sway = 0.15 + 0.85 * Math.abs(state.travel * 2 - 1);
    const step = reduced ? 0 : Math.sin(state.travel * Math.PI * 7) * 0.025 * Math.sin(state.travel * Math.PI); // langkah halus
    camera.position.set(pointer.sx * 0.35 * sway, pointer.sy * 0.16 * sway + step + state.scroll * 2.5, z);
    camera.lookAt(0, 0.1 + state.scroll * 1.5, z - 10);
    sun.position.set(-8, 9, z + 3);
    sun.target.position.set(0, GROUND, z - 9);
  }

  let raf = 0;
  let running = false;
  let elapsed = 0;
  let last = 0;
  function draw() { pose(elapsed); renderer.render(scene, camera); }
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    closedZ = Math.max(START_Z, 0.6 + 1.95 / (Math.tan(Math.PI / 8) * camera.aspect)); // Gapura utuh di layar sempit.
    if (!running) draw();
  }
  function loop(now: number) {
    raf = requestAnimationFrame(loop);
    elapsed += Math.min(0.05, (now - last) / 1000);
    last = now;
    draw();
  }
  function setRunning(on: boolean) {
    on = on && !reduced;
    if (on === running) return;
    running = on;
    cancelAnimationFrame(raf);
    if (on) { last = performance.now(); raf = requestAnimationFrame(loop); }
  }
  const sizes = new ResizeObserver(resize);
  sizes.observe(canvas);
  const visibility = new IntersectionObserver(([entry]) => setRunning(entry.isIntersecting));
  visibility.observe(canvas);
  const move = (e: PointerEvent) => { pointer.x = (e.clientX / innerWidth) * 2 - 1; pointer.y = 1 - (e.clientY / innerHeight) * 2; };
  addEventListener("pointermove", move, { passive: true });
  resize();

  let timeline: gsap.core.Timeline | null = null;
  return {
    open(instant, done) {
      timeline?.kill();
      if (instant) {
        Object.assign(state, { part: 1, travel: 1 });
        draw();
        done();
        return;
      }
      gsap.ticker.lagSmoothing(0); // Durasi tetap sama di perangkat yang lambat.
      timeline = gsap.timeline()
        .to(state, { part: 1, duration: 2.6, ease: "power2.inOut" }, 0)
        .to(state, { travel: 1, duration: 4.4, ease: "power2.inOut" }, 0.9)
        .call(done, undefined, 4.6);
    },
    close() {
      timeline?.kill();
      Object.assign(state, { part: 0, travel: 0, scroll: 0 });
      draw();
    },
    scroll(p) { state.scroll = p; if (!running) draw(); },
    dispose() {
      timeline?.kill();
      setRunning(false);
      sizes.disconnect();
      visibility.disconnect();
      removeEventListener("pointermove", move);
      disposables.reverse().forEach((d) => d.dispose());
    },
  };
}
