// Adegan 3D "Taman Kertas". Semua bentuk dibuat dari kode, tanpa berkas gambar.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import gsap from "gsap";
import type { StageScene } from "./PaperStage";

const C = {
  sky: "#cfe3e4", night: "#123f3a", leaf: "#2c6b55", sage: "#7fa58a", mist: "#a9c8bd",
  coral: "#ea5a41", coralDeep: "#b5302b", blush: "#f6b7a4", ivory: "#fbf3e4", gold: "#efb13f",
};
const START_Z = 10;
const END_Z = -8;

function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function paperTexture() {
  const rnd = random(7);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  const image = ctx.createImageData(256, 256);
  for (let i = 0; i < image.data.length; i += 4) {
    const v = 228 + rnd() * 27;
    image.data[i] = image.data[i + 1] = image.data[i + 2] = v;
    image.data[i + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  ctx.lineWidth = 0.7;
  for (let i = 0; i < 320; i++) {
    const x = rnd() * 256, y = rnd() * 256, a = rnd() * 6.3;
    ctx.strokeStyle = rnd() > 0.5 ? "#ffffff66" : "#77777733";
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * 11, y + Math.sin(a) * 11);
    ctx.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

/** Kelopak melengkung; engselnya di pangkal (y = 0) sehingga bisa membuka. */
function petal(length: number, width: number, base: string, tip: string, cup = 0.5, curl = 0.25, across = 8, along = 12) {
  const g = new THREE.PlaneGeometry(1, 1, across, along);
  const p = g.attributes.position;
  const colors = new Float32Array(p.count * 3);
  const from = new THREE.Color(base), to = new THREE.Color(tip), mix = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2;
    const t = p.getY(i) + 0.5;
    const half = (width / 2) * (0.16 + 0.84 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.06 + t * 0.62)), 1.15));
    const round = 1 - 0.2 * u * u * t * t;
    const notch = 0.05 * Math.exp(-u * u * 14) * t ** 6;
    p.setXYZ(i, u * half * Math.sqrt(1 - 0.5 * t ** 8), length * (t * round - notch),
      length * (cup * u * u * half - curl * t * t * t + 0.03 * Math.sin(u * 7) * t));
    mix.copy(from).lerp(to, Math.pow(t, 0.8)).toArray(colors, i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}

function smallFlower(base: string, tip: string, center: string) {
  const parts: THREE.BufferGeometry[] = [];
  for (const [count, length, tilt, offset] of [[7, 0.5, 0.28, 0], [6, 0.37, 0.65, 0.4], [4, 0.24, 1.05, 0.2]]) {
    for (let i = 0; i < count; i++) {
      parts.push(petal(length, length * 0.95, base, tip, 0.6, 0.2, 4, 5).rotateX(tilt).translate(0, 0.03, 0.02)
        .rotateZ((i / count) * Math.PI * 2 + offset));
    }
  }
  const bud = new THREE.SphereGeometry(0.085, 8, 6).translate(0, 0, 0.1);
  const c = new THREE.Color(center);
  bud.setAttribute("color", new THREE.Float32BufferAttribute(Array.from({ length: bud.attributes.position.count }, () => c.toArray()).flat(), 3));
  parts.push(bud);
  const merged = mergeGeometries(parts)!;
  parts.forEach((g) => g.dispose());
  return merged;
}

/** Tangkai daun bersirip, terlipat di tengah seperti kertas. */
function sprig(color: string, tip: string) {
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 9; i++) {
    const side = i % 2 ? 1 : -1;
    const s = 0.44 - i * 0.025;
    const leaf = petal(s, s * 0.46, color, tip, -0.9, 0.12, 2, 4);
    parts.push((i === 8 ? leaf : leaf.rotateZ(side * -0.95)).translate(0, 0.14 + i * 0.12, 0.02));
  }
  parts.push(petal(1.15, 0.035, color, color, 0, 0, 1, 2));
  const merged = mergeGeometries(parts)!;
  parts.forEach((g) => g.dispose());
  return merged;
}

/** Bola kertas lipat: banyak sirip tipis mengelilingi satu sumbu. */
function honeycomb(rx: number, ry: number, fins = 18) {
  const shape = new THREE.Shape();
  shape.moveTo(0, -ry);
  shape.absellipse(0, 0, rx, ry, -Math.PI / 2, Math.PI / 2, false);
  const one = new THREE.ShapeGeometry(shape, 16);
  const merged = mergeGeometries(Array.from({ length: fins }, (_, i) => one.clone().rotateY((i / fins) * Math.PI * 2)))!;
  one.dispose();
  return merged;
}

export function createPaperGarden(canvas: HTMLCanvasElement, reduced: boolean): StageScene {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  const small = Math.min(innerWidth, innerHeight) < 600;
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.75 : 2));
  renderer.shadowMap.enabled = true;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(C.sky);
  scene.fog = new THREE.Fog(C.sky, 14, 52);
  const camera = new THREE.PerspectiveCamera(45, 1, 0.05, 90);
  const rnd = random(21);
  const grain = paperTexture();
  const disposables: { dispose(): void }[] = [grain, renderer];

  const paper = (color: string, vertex = false) => {
    const m = new THREE.MeshStandardMaterial({
      color: vertex ? "#ffffff" : color, vertexColors: vertex, roughness: 1, side: THREE.DoubleSide, map: grain, bumpMap: grain, bumpScale: 0.6,
    });
    disposables.push(m);
    return m;
  };
  function add(geometry: THREE.BufferGeometry, material: THREE.MeshStandardMaterial, parent: THREE.Object3D = scene) {
    disposables.push(geometry);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  scene.add(new THREE.HemisphereLight("#fffaf0", "#86aa9c", 1.75));
  const sun = new THREE.DirectionalLight("#fff0d4", 2.35);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 45 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.025;
  sun.shadow.radius = 5;
  scene.add(sun, sun.target);

  // --- Lembaran berlubang yang dilewati kamera ---
  const colored = paper("", true);
  [[0, 1.2, C.night], [-2.6, 1.55, C.leaf], [-5.2, 1.95, C.sage]].forEach(([z, r, color], layer) => {
    const shape = new THREE.Shape([[-26, -18], [26, -18], [26, 18], [-26, 18]].map(([x, y]) => new THREE.Vector2(x, y)));
    const lobes = 11 + layer * 2;
    const hole = Array.from({ length: 220 }, (_, i) => {
      const a = (i / 220) * Math.PI * 2;
      const q = (r as number) * (1 + 0.07 * Math.abs(Math.sin((a * lobes) / 2)));
      return new THREE.Vector2(Math.cos(a) * q, Math.sin(a) * q);
    });
    shape.holes.push(new THREE.Path(hole));
    const sheet = add(new THREE.ExtrudeGeometry(shape, { depth: 0.07, bevelEnabled: false }), paper(color as string));
    sheet.position.z = (z as number) - 0.07;
    sheet.castShadow = false; // Lembaran selebar layar akan menggelapkan seluruh taman.
  });

  // --- Bunga raksasa ---
  const giant = new THREE.Group();
  scene.add(giant);
  const petals: { pivot: THREE.Group; ring: number; r: number; tilt: number }[] = [];
  const rings = [
    { n: 9, length: 1.32, width: 1.15, r: 0.36, tilt: 0.16, base: C.coralDeep, tip: C.coral },
    { n: 8, length: 1.12, width: 1.02, r: 0.28, tilt: 0.42, base: C.coralDeep, tip: "#ef6b4d" },
    { n: 7, length: 0.92, width: 0.88, r: 0.2, tilt: 0.68, base: "#c23b31", tip: "#f48263" },
    { n: 6, length: 0.7, width: 0.7, r: 0.13, tilt: 0.95, base: "#d24a3a", tip: "#f89f80" },
    { n: 5, length: 0.48, width: 0.5, r: 0.07, tilt: 1.2, base: "#e0604a", tip: C.blush },
  ];
  rings.forEach((ring, index) => {
    const geometry = petal(ring.length, ring.width, ring.base, ring.tip, 0.42, 0.2);
    for (let i = 0; i < ring.n; i++) {
      const arm = new THREE.Group();
      arm.rotation.z = (i / ring.n) * Math.PI * 2 + index * 0.37;
      const pivot = new THREE.Group();
      pivot.position.z = 0.16 + index * 0.07 + (i % 2) * 0.025;
      add(geometry, colored, pivot);
      arm.add(pivot);
      giant.add(arm);
      petals.push({ pivot, ring: index, r: ring.r, tilt: ring.tilt + (rnd() - 0.5) * 0.08 });
    }
  });

  const stamens = new THREE.Group();
  giant.add(stamens);
  const pollen = new THREE.SphereGeometry(0.035, 10, 8);
  const gold = paper(C.gold);
  for (let i = 0; i < 34; i++) {
    const a = i * 2.39996, q = 0.026 * Math.sqrt(i);
    add(pollen, gold, stamens).position.set(Math.cos(a) * q, Math.sin(a) * q, 0.5 - q * q * 3);
  }
  add(new THREE.CircleGeometry(0.24, 24), paper(C.coralDeep), stamens).position.z = 0.4;

  // --- Bunga dan daun yang digandakan ---
  type Spot = { p: THREE.Vector3; r: THREE.Euler; s: number; delay: number };
  const clusters: { mesh: THREE.InstancedMesh; spots: Spot[]; always: boolean }[] = [];
  const dummy = new THREE.Object3D();
  function scatter(geometry: THREE.BufferGeometry, spots: Spot[], always = false) {
    disposables.push(geometry);
    const mesh = new THREE.InstancedMesh(geometry, colored, spots.length);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    scene.add(mesh);
    clusters.push({ mesh, spots, always });
  }
  const spot = (x: number, y: number, z: number, s: number, rz = rnd() * 6.3, delay = rnd(), tilt = 0.35): Spot => ({
    p: new THREE.Vector3(x, y, z), r: new THREE.Euler((rnd() - 0.5) * tilt, (rnd() - 0.5) * tilt, rz), s, delay,
  });

  const flowers = [
    smallFlower(C.coralDeep, C.coral, C.gold),
    smallFlower("#ec8f7d", "#fbd3c4", C.gold),
    smallFlower("#e9d7b4", "#fffaf0", C.gold),
    smallFlower("#d98a1f", "#f7c556", "#8f3a22"),
  ];
  const sprigs = [sprig("#1d5546", "#5d9a7b"), sprig("#5f8e73", "#b4d0b3")];

  // Karangan di sampul dan tepi setiap lembaran.
  const coverLeaves: [Spot[], Spot[]] = [[], []];
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2 + rnd() * 0.12;
    coverLeaves[i % 2].push(spot(Math.cos(a) * 1.22, Math.sin(a) * 1.22, 0.01 + (i % 3) * 0.012, 0.7 + rnd() * 0.24, a - Math.PI / 2 + (rnd() - 0.5) * 0.4, 0, 0.1));
  }
  scatter(sprigs[0], coverLeaves[0], true);
  scatter(sprigs[1], coverLeaves[1], true);
  flowers.forEach((geometry, kind) => {
    const spots: Spot[] = [];
    [[-2.6, 1.78], [-5.2, 2.2]].forEach(([z, r], layer) => {
      for (let i = 0; i < 5; i++) {
        const a = ((i * 4 + kind) / 20) * Math.PI * 2 + layer * 0.2;
        spots.push(spot(Math.cos(a) * r, Math.sin(a) * r, z + 0.06, 0.65 + rnd() * 0.55));
      }
    });
    scatter(geometry, spots, true);
  });

  // --- Taman ---
  const garden = new THREE.Group();
  scene.add(garden);
  function hill(z: number, y: number, amp: number, phase: number, color: string) {
    const shape = new THREE.Shape();
    shape.moveTo(-34, -22);
    for (let x = -34; x <= 34; x += 0.4) shape.lineTo(x, y + Math.sin(x * 0.33 + phase) * amp + Math.sin(x * 0.81 + phase * 2) * amp * 0.28);
    shape.lineTo(34, -22);
    add(new THREE.ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: false }), paper(color), garden).position.z = z;
  }
  hill(-15.4, -2.75, 0.16, 1.2, C.leaf);
  hill(-20.5, -1.95, 0.35, 2.6, C.sage);
  hill(-25, -1.1, 0.8, 0.5, "#93b8a3");
  hill(-31, 0.3, 1.5, 3.7, C.mist);
  const disc = add(new THREE.CylinderGeometry(4.3, 4.3, 0.14, 90).rotateX(Math.PI / 2), paper("#f9cf78"), garden);
  disc.material.fog = false;
  disc.position.set(0, 0.7, -37);
  const halo = add(new THREE.CylinderGeometry(5.7, 5.7, 0.1, 90).rotateX(Math.PI / 2), paper("#f8e3b8"), garden);
  halo.material.fog = false;
  halo.position.set(0, 0.7, -38);

  // Gazebo kertas
  const gazebo = new THREE.Group();
  gazebo.position.set(0, -2.75, -18);
  garden.add(gazebo);
  const ivory = paper(C.ivory);
  [[1.5, 0.14, 0.07], [1.32, 0.14, 0.21]].forEach(([r, h, y]) => { add(new THREE.CylinderGeometry(r, r, h, 40), ivory, gazebo).position.y = y; });
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * Math.PI * 2;
    const column = add(new THREE.CylinderGeometry(0.055, 0.07, 1.75, 10), ivory, gazebo);
    column.position.set(Math.sin(a) * 1.12, 1.15, Math.cos(a) * 1.12);
  }
  add(new THREE.CylinderGeometry(1.3, 1.24, 0.16, 40), ivory, gazebo).position.y = 2.08;
  const dome = Array.from({ length: 14 }, (_, i) => {
    const t = i / 13;
    return new THREE.Vector2(Math.max(0.001, 1.28 * Math.cos((t * Math.PI) / 2) ** 0.8), 2.16 + Math.sin((t * Math.PI) / 2) * 0.98);
  });
  const roof = paper(C.coral);
  roof.flatShading = true;
  add(new THREE.LatheGeometry(dome, 16), roof, gazebo);
  const finial = add(honeycomb(0.11, 0.16, 12), paper(C.gold), gazebo);
  finial.position.y = 3.28;

  // Pohon kertas lipat
  const trunk = paper("#8a5a44");
  const crowns = [paper("#3d7f63"), paper("#6da081"), paper("#f2a48e"), paper("#f3c463")];
  for (const [x, z, s, c] of [[-2.15, -20, 1, 0], [2.2, -20.2, 0.92, 2], [-3.9, -18.5, 1.3, 2], [4, -18.8, 1.4, 1], [-6.2, -21, 1.6, 1], [6.4, -21, 1.5, 3], [-9, -19, 1.7, 3], [9.2, -19.5, 1.8, 0], [-3.4, -24.5, 1, 3], [3.6, -24.5, 1.1, 0], [-12.5, -22, 2, 0], [12.5, -22, 2, 2]]) {
    const tree = new THREE.Group();
    tree.position.set(x, -2.6, z);
    tree.scale.setScalar(s);
    garden.add(tree);
    add(new THREE.CylinderGeometry(0.045, 0.07, 1.3, 8), trunk, tree).position.y = 0.6;
    add(honeycomb(0.62, 0.88), crowns[c], tree).position.y = 1.85;
  }

  // Awan dan burung
  const cloudShape = new THREE.Shape();
  cloudShape.moveTo(-1.5, 0);
  cloudShape.bezierCurveTo(-1.6, 0.55, -0.9, 0.65, -0.75, 0.4);
  cloudShape.bezierCurveTo(-0.6, 1.1, 0.35, 1.05, 0.4, 0.5);
  cloudShape.bezierCurveTo(0.75, 0.85, 1.5, 0.6, 1.45, 0);
  cloudShape.closePath();
  const cloudGeometry = new THREE.ExtrudeGeometry(cloudShape, { depth: 0.08, bevelEnabled: false });
  const white = paper("#ffffff");
  const clouds = [[-4.2, 3.2, -30, 1.3], [4.4, 5, -31.5, 1.5], [-9, 6, -33, 1.8], [10, 3.6, -30, 1.6]].map(([x, y, z, s]) => {
    const cloud = add(cloudGeometry, white, garden);
    cloud.position.set(x, y, z);
    cloud.scale.setScalar(s);
    return { cloud, x };
  });
  const wing = new THREE.BufferGeometry();
  wing.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0.2, 0, 0, -0.2, 0.55, 0.05, -0.18], 3));
  wing.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 0, 1, 1, 1], 2));
  wing.computeVertexNormals();
  const birds = Array.from({ length: 5 }, (_, i) => {
    const bird = new THREE.Group();
    const left = add(wing, white, bird), right = add(wing, white, bird);
    left.scale.x = -1;
    bird.scale.setScalar(0.5 + (i % 3) * 0.12);
    garden.add(bird);
    return { bird, left, right, i };
  });

  // Hamparan bunga depan
  const meadow: Spot[][] = [[], [], [], []];
  const meadowLeaves: [Spot[], Spot[]] = [[], []];
  for (let i = 0; i < 190; i++) {
    const depth = rnd();
    const z = -12.2 - depth * 3;
    const x = (i / 190 - 0.5) * 13 + (rnd() - 0.5) * 0.5;
    const y = -1.92 - depth * 0.62 + rnd() * 0.42 + Math.min(0.75, Math.abs(x) * 0.12);
    meadow[Math.floor(rnd() * 4)].push(spot(x, y, z, 0.38 + rnd() * 0.42, rnd() * 6.3, Math.abs(x) * 0.08 + rnd() * 0.4, 0.8));
    meadowLeaves[i % 2].push(spot(x + (rnd() - 0.5) * 0.5, y - 0.62, z - 0.12, 0.62 + rnd() * 0.45, (rnd() - 0.5) * 0.8, Math.abs(x) * 0.07 + rnd() * 0.25));
  }
  flowers.forEach((g, i) => scatter(g, meadow[i]));
  sprigs.forEach((g, i) => scatter(g, meadowLeaves[i]));

  // Kelopak beterbangan
  const drift = new THREE.InstancedMesh(petal(0.13, 0.11, C.coral, C.blush, 2, 0.4, 2, 3), colored, small ? 34 : 60);
  disposables.push(drift.geometry);
  drift.frustumCulled = false;
  scene.add(drift);
  const flakes = Array.from({ length: drift.count }, () => ({ x: (rnd() - 0.5) * 9, y: rnd() * 7, z: -11.5 - rnd() * 8, v: 0.16 + rnd() * 0.22, a: rnd() * 6.3 }));

  const state = { petals: 0, travel: 0, bloom: 0, scroll: 0 };
  let lastBloom = -1;
  let closedZ = START_Z;
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  const ease = (t: number) => 1 - (1 - t) ** 3;
  const clamp = (t: number) => Math.min(1, Math.max(0, t));

  function pose(time: number) {
    for (const item of petals) {
      const k = ease(clamp(state.petals * 1.6 - (4 - item.ring) * 0.15));
      const breath = reduced ? 0 : Math.sin(time * 1.1 + item.ring * 0.7) * 0.025 * (1 - k);
      item.pivot.position.y = item.r + (1.22 - item.r) * k;
      item.pivot.rotation.x = item.tilt * (1 - k) + (0.12 + item.ring * 0.14) * k + breath;
    }
    stamens.scale.setScalar(Math.max(0.0001, 1 - clamp(state.petals * 3)));
    giant.rotation.z = state.petals * 0.5;
    if (state.bloom !== lastBloom) {
      for (const { mesh, spots, always } of clusters) {
        if (always && lastBloom >= 0) continue;
        spots.forEach((s, i) => {
          const k = always ? 1 : ease(clamp(state.bloom * 2 - s.delay));
          dummy.position.copy(s.p);
          dummy.rotation.copy(s.r);
          if (!always) dummy.rotation.z += (1 - k) * 1.4;
          dummy.scale.setScalar(Math.max(0.0001, s.s * k));
          dummy.updateMatrix();
          mesh.setMatrixAt(i, dummy.matrix);
        });
        mesh.instanceMatrix.needsUpdate = true;
      }
      gazebo.scale.setScalar(0.6 + 0.4 * ease(clamp(state.bloom * 1.5)));
      lastBloom = state.bloom;
    }
    clouds.forEach(({ cloud, x }, i) => { cloud.position.x = x + Math.sin(time * 0.1 + i * 2) * 0.7; });
    birds.forEach(({ bird, left, right, i }) => {
      const a = time * 0.14 + i * 0.22;
      bird.position.set(Math.sin(a) * 4.2, 1 + i * 0.16 + Math.sin(a * 2.3 + i) * 0.35, -22 + Math.cos(a) * 2.5);
      bird.rotation.y = Math.PI / 2 + a;
      const flap = Math.sin(time * 7 + i) * 0.55;
      left.rotation.z = -flap;
      right.rotation.z = flap;
    });
    flakes.forEach((f, i) => {
      dummy.position.set(f.x + Math.sin(time * 0.5 + f.a) * 0.5, 3.6 - ((f.y + time * f.v) % 7), f.z);
      dummy.rotation.set(time * 0.8 + f.a, f.a + time * 0.5, f.a);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      drift.setMatrixAt(i, dummy.matrix);
    });
    drift.instanceMatrix.needsUpdate = true;

    pointer.sx += (pointer.x - pointer.sx) * 0.04;
    pointer.sy += (pointer.y - pointer.sy) * 0.04;
    const z = THREE.MathUtils.lerp(closedZ, END_Z, state.travel) - state.scroll * 3.1;
    // Goyangan kamera dikecilkan saat melewati lubang supaya tidak menembus kertas.
    const sway = 0.12 + 0.88 * Math.abs(state.travel * 2 - 1);
    camera.position.set(pointer.sx * 0.3 * sway, pointer.sy * 0.18 * sway - state.scroll * 0.35, z);
    camera.lookAt(0, -state.scroll * 0.5, z - 10);
    sun.position.set(-5, 8, z + 1);
    sun.target.position.set(0, 0, z - 10);
  }

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    // Seluruh bunga tetap terlihat di layar yang sangat sempit.
    closedZ = Math.max(START_Z, 1.72 / (Math.tan(Math.PI / 8) * camera.aspect));
    if (!running) draw();
  }
  let raf = 0;
  let running = false;
  let elapsed = 0;
  let last = 0;
  function draw() { pose(elapsed); renderer.render(scene, camera); }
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
  if (process.env.NODE_ENV === "development") canvas.dataset.triangles = String(renderer.info.render.triangles);

  let timeline: gsap.core.Timeline | null = null;
  return {
    open(instant, done) {
      timeline?.kill();
      if (instant) {
        Object.assign(state, { petals: 1, travel: 1, bloom: 1 });
        draw();
        done();
        return;
      }
      gsap.ticker.lagSmoothing(0); // Durasi tetap sama di perangkat yang lambat.
      timeline = gsap.timeline()
        .to(state, { petals: 1, duration: 2.3, ease: "power1.inOut" }, 0)
        .to(state, { travel: 1, duration: 3.9, ease: "power2.inOut" }, 0.9)
        .to(state, { bloom: 1, duration: 2.6, ease: "none" }, 2.7)
        .call(done, undefined, 4);
    },
    close() {
      timeline?.kill();
      Object.assign(state, { petals: 0, travel: 0, bloom: 0, scroll: 0 });
      draw();
    },
    scroll(p) { state.scroll = p; if (!running) draw(); },
    dispose() {
      timeline?.kill();
      setRunning(false);
      sizes.disconnect();
      visibility.disconnect();
      removeEventListener("pointermove", move);
      clusters.forEach(({ mesh }) => mesh.dispose());
      drift.dispose();
      disposables.forEach((d) => d.dispose());
    },
  };
}
