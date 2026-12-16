// Adegan 3D "Malam Lentera": lentera kertas terbuka, lalu kamera masuk ke danau malam penuh lentera.
// Semua bentuk dibuat dari kode, tanpa berkas gambar.
import * as THREE from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import gsap from "gsap";
import type { StageScene } from "../taman-kertas/PaperStage";

const START_Z = 10;
const END_Z = -8;
const WATER = -2.2;
const PANELS = 10;

function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvasTexture(w: number, h: number, paint: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  paint(canvas.getContext("2d")!);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** Cahaya bulat yang memudar ke tepi. */
const glowTexture = () => canvasTexture(128, 128, (ctx) => {
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "#ffffffff");
  g.addColorStop(0.18, "#ffffff8c");
  g.addColorStop(0.45, "#ffffff2b");
  g.addColorStop(1, "#ffffff00");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
});

/** Kertas lentera: terang di tengah, motif kawung di pita atas dan bawah. */
const lanternTexture = () => canvasTexture(256, 768, (ctx) => {
  const light = ctx.createLinearGradient(0, 0, 0, 768);
  [[0, "#b5431f"], [0.2, "#e8782f"], [0.5, "#ffd488"], [0.68, "#ffc069"], [0.86, "#e57630"], [1, "#a83c1c"]].forEach(([at, c]) => light.addColorStop(at as number, c as string));
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, 256, 768);
  const edge = ctx.createLinearGradient(0, 0, 256, 0);
  edge.addColorStop(0, "#7a240f80");
  edge.addColorStop(0.28, "#7a240f00");
  edge.addColorStop(0.72, "#7a240f00");
  edge.addColorStop(1, "#7a240f80");
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, 256, 768);
  const rnd = random(5);
  for (let i = 0; i < 420; i++) {
    const x = rnd() * 256, y = rnd() * 768, a = rnd() * 6.3, l = 8 + rnd() * 18;
    ctx.strokeStyle = rnd() > 0.5 ? "#fff3cf22" : "#8c36121c";
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    ctx.stroke();
  }
  const kawung = (cx: number, cy: number, r: number) => {
    for (let k = 0; k < 4; k++) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.PI / 4 + (k * Math.PI) / 2);
      ctx.beginPath();
      ctx.ellipse(r * 0.62, 0, r * 0.52, r * 0.27, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  };
  ctx.fillStyle = "#6d1f1180";
  for (const top of [44, 596]) for (let row = 0; row < 2; row++) for (let col = 0; col < 4; col++) kawung(32 + col * 64, top + 32 + row * 64, 40);
  ctx.fillStyle = "#6d1f1199";
  for (const y of [36, 178, 588, 730]) ctx.fillRect(0, y, 256, 4);
  ctx.fillStyle = "#8c2d1650";
  kawung(128, 384, 74);
});

const skyTexture = () => canvasTexture(16, 512, (ctx) => {
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  [[0, "#080a26"], [0.34, "#12164a"], [0.62, "#2b2a72"], [0.8, "#5a3f86"], [0.93, "#a35d7f"], [1, "#d98a72"]].forEach(([at, c]) => g.addColorStop(at as number, c as string));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 16, 512);
});

function tint(g: THREE.BufferGeometry, color: (x: number, y: number, z: number) => THREE.Color) {
  const p = g.attributes.position;
  const out = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) color(p.getX(i), p.getY(i), p.getZ(i)).toArray(out, i * 3);
  g.setAttribute("color", new THREE.BufferAttribute(out, 3));
  return g;
}
function ramp(stops: [number, string][]) {
  const list = stops.map(([at, c]) => [at, new THREE.Color(c)] as const);
  return (t: number) => {
    const i = Math.max(1, list.findIndex(([at]) => at >= t));
    const [a, ca] = list[i - 1], [b, cb] = list[i];
    return ca.clone().lerp(cb, Math.min(1, Math.max(0, (t - a) / (b - a))));
  };
}
function merge(parts: THREE.BufferGeometry[]) {
  const merged = mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)))!;
  parts.forEach((g) => g.dispose());
  return merged;
}

const profile = (v: number) => 0.74 + 0.66 * Math.sin(Math.PI * (0.06 + v * 0.88)) ** 0.8; // jari-jari lentera, v = 0..1
const HEIGHT = 2.7;

/** Satu bilah lentera beserta rangkanya; engsel di tepi bawah (titik nol). */
function panelGeometry() {
  const steps = 20, half = Math.tan(Math.PI / PANELS), r0 = profile(0);
  const pos: number[] = [], uv: number[] = [], index: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const v = i / steps, r = profile(v);
    for (const s of [-1, 1]) { pos.push(s * half * r, v * HEIGHT, r - r0); uv.push((s + 1) / 2, v); }
    if (i < steps) { const a = i * 2; index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const paper = new THREE.BufferGeometry();
  paper.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  paper.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  paper.setIndex(index);
  const rib = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 12 }, (_, i) => {
    const v = i / 11, r = profile(v);
    return new THREE.Vector3(half * r, v * HEIGHT, r - r0 + 0.012);
  })), 24, 0.022, 5);
  return { paper, rib };
}

const WaterShader = {
  name: "LakeShader",
  uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, time: { value: 0 }, eye: { value: new THREE.Vector3() } },
  vertexShader: `
    uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vWorld;
    void main() {
      vUv = textureMatrix * vec4(position, 1.0);
      vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: `
    uniform vec3 color; uniform sampler2D tDiffuse; uniform float time; uniform vec3 eye;
    varying vec4 vUv; varying vec3 vWorld;
    void main() {
      vec2 p = vWorld.xz;
      float far = length(vWorld - eye);
      float calm = 1.0 / (1.0 + far * 0.09);
      float a = sin(p.x * 1.1 + p.y * 4.2 + time * 0.9) + sin(p.x * -1.9 + p.y * 7.1 - time * 1.25) * 0.6;
      float b = sin(p.x * 5.3 + p.y * 12.0 + time * 1.7) * 0.35 + sin(p.x * -3.7 + p.y * 17.0 - time * 2.1) * 0.25;
      float n = a + b;
      vec2 uv = vUv.xy / vUv.w + vec2(n * 0.0045, n * 0.013) * calm;
      vec3 mirror = texture2D(tDiffuse, clamp(uv, 0.002, 0.998)).rgb;
      float slope = clamp((eye.y - vWorld.y) / far, 0.0, 1.0);
      vec3 col = mix(mirror * vec3(0.82, 0.84, 0.98), color, slope * 0.62);
      col += vec3(0.16, 0.13, 0.3) * smoothstep(1.35, 2.1, n) * 0.22 * calm;
      gl_FragColor = vec4(col, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
};

export function createLanternNight(canvas: HTMLCanvasElement, reduced: boolean): StageScene {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  const small = Math.min(innerWidth, innerHeight) < 600;
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.75 : 2));
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#0b0e30");
  const camera = new THREE.PerspectiveCamera(45, 1, 0.05, 140);
  scene.add(camera);
  const rnd = random(33);
  const disposables: { dispose(): void }[] = [renderer];
  const keep = <T extends { dispose(): void }>(d: T) => { disposables.push(d); return d; };
  const glow = keep(glowTexture());

  const matte = (color: string, vertex = false) => keep(new THREE.MeshStandardMaterial({ color, vertexColors: vertex, roughness: 0.9, side: THREE.DoubleSide }));
  const flat = (color: string, options: THREE.MeshBasicMaterialParameters = {}) => keep(new THREE.MeshBasicMaterial({ color, ...options }));
  const light = (color: string, opacity = 1) => flat(color, { map: glow, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending });
  function add(geometry: THREE.BufferGeometry, material: THREE.Material, parent: THREE.Object3D, x = 0, y = 0, z = 0) {
    const mesh = new THREE.Mesh(keep(geometry), material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }
  const quad = keep(new THREE.PlaneGeometry(1, 1));
  function halo(material: THREE.Material, parent: THREE.Object3D, size: number, x = 0, y = 0, z = 0) {
    const mesh = new THREE.Mesh(quad, material);
    mesh.position.set(x, y, z);
    mesh.scale.setScalar(size);
    parent.add(mesh);
    return mesh;
  }

  scene.add(new THREE.HemisphereLight("#7d86d8", "#2a1c45", 1.5));
  const moonlight = new THREE.DirectionalLight("#a9b6ff", 1.1);
  moonlight.position.set(6, 9, 4);
  scene.add(moonlight);

  // --- Langit ---
  const skyMap = keep(skyTexture());
  add(new THREE.PlaneGeometry(170, 62), flat("#ffffff", { map: skyMap }), scene, 0, 28.6, -90);
  // Pantulan langit di bawah sampul, sebelum danau sesungguhnya terlihat.
  const coverWater = add(new THREE.PlaneGeometry(170, 62), flat("#6f6a9c", { map: skyMap, side: THREE.DoubleSide }), scene, 0, -33.4, -90);
  coverWater.scale.y = -1;
  const starAt: number[] = [];
  for (let i = 0; i < 420; i++) starAt.push((rnd() - 0.5) * 120, 5 + rnd() * 50, -86);
  const stars = new THREE.BufferGeometry();
  stars.setAttribute("position", new THREE.Float32BufferAttribute(starAt, 3));
  scene.add(new THREE.Points(keep(stars), keep(new THREE.PointsMaterial({ color: "#e9e6ff", size: small ? 2.4 : 2.2, sizeAttenuation: false, transparent: true, opacity: 0.8 }))));

  // --- Lentera sampul ---
  const cover = new THREE.Group();
  scene.add(cover);
  const wood = matte("#5b2a20"), brass = matte("#d89a45");
  const coverHalo = halo(light("#ff9440", 0.5), cover, 9, 0, 0, -1.6);
  const { paper, rib } = panelGeometry();
  keep(paper);
  keep(rib);
  const paperMaterial = flat("#ffffff", { map: keep(lanternTexture()), side: THREE.DoubleSide });
  const panels = Array.from({ length: PANELS }, (_, i) => {
    const arm = new THREE.Group();
    arm.rotation.y = (i / PANELS) * Math.PI * 2;
    const hinge = new THREE.Group();
    hinge.position.set(0, -HEIGHT / 2, profile(0));
    hinge.add(new THREE.Mesh(paper, paperMaterial), new THREE.Mesh(rib, wood));
    arm.add(hinge);
    cover.add(arm);
    return { hinge, order: Math.abs(Math.sin(((i / PANELS) * Math.PI * 2) / 2)) };
  });
  const topCap = new THREE.Group(), base = new THREE.Group();
  cover.add(topCap, base);
  const rTop = profile(1) / Math.cos(Math.PI / PANELS);
  for (const [group, sign] of [[topCap, 1], [base, -1]] as const) {
    const y = (sign * HEIGHT) / 2;
    add(new THREE.CylinderGeometry(rTop + 0.05, rTop + 0.05, 0.13, PANELS), wood, group, 0, y + sign * 0.03).rotation.y = Math.PI / PANELS;
    add(new THREE.CylinderGeometry(sign > 0 ? 0.42 : rTop - 0.06, sign > 0 ? rTop - 0.06 : 0.42, 0.17, PANELS), brass, group, 0, y + sign * 0.18).rotation.y = Math.PI / PANELS;
  }
  add(new THREE.TorusGeometry(0.15, 0.025, 8, 24), brass, topCap, 0, HEIGHT / 2 + 0.4);
  add(new THREE.CylinderGeometry(0.012, 0.012, 9, 5), wood, topCap, 0, HEIGHT / 2 + 5.05);
  const threads = merge(Array.from({ length: 16 }, (_, i) => new THREE.CylinderGeometry(0.007, 0.01, 0.62, 4).translate(Math.cos(i * 2.4) * 0.011 * Math.sqrt(i) * 1.4, -0.38, Math.sin(i * 2.4) * 0.011 * Math.sqrt(i) * 1.4)));
  const tassel = matte("#c4472b");
  add(new THREE.SphereGeometry(0.075, 12, 10), brass, base, 0, -HEIGHT / 2 - 0.33);
  add(threads, tassel, base, 0, -HEIGHT / 2 - 0.36);
  const core = halo(light("#ffdf9a", 0), cover, 3);

  // Kilau kecil di sekitar sampul
  const motes = Array.from({ length: 26 }, () => ({ x: (rnd() - 0.5) * 7, y: (rnd() - 0.5) * 8, z: -2 - rnd() * 5, s: 0.1 + rnd() * 0.2, a: rnd() * 6.3 }));
  const moteMesh = new THREE.InstancedMesh(quad, light("#ffb35c", 0.8), motes.length);
  moteMesh.frustumCulled = false;
  cover.add(moteMesh);

  // --- Danau ---
  const lake = new THREE.Group();
  scene.add(lake);
  const water = new Reflector(keep(new THREE.PlaneGeometry(170, 92)), { color: "#0c1038", textureWidth: small ? 640 : 1024, textureHeight: small ? 896 : 768, shader: WaterShader });
  keep(water);
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, WATER, -44);
  lake.add(water);
  const waterUniforms = (water.material as THREE.ShaderMaterial).uniforms;

  // Bulan dan gunung berlapis
  halo(light("#b9b4ff", 0.55), lake, 17, 5.4, 8.4, -84);
  add(new THREE.CircleGeometry(1.75, 48), flat("#fff3d6"), lake, 5.4, 8.4, -83.5);
  function ridge(z: number, color: string, height: (x: number) => number) {
    const shape = new THREE.Shape();
    shape.moveTo(-75, -6);
    for (let x = -75; x <= 75; x += 0.5) shape.lineTo(x, WATER + height(x));
    shape.lineTo(75, -6);
    add(new THREE.ShapeGeometry(shape), flat(color), lake, 0, 0, z);
  }
  const peak = (x: number, at: number, h: number, w: number) => h * Math.exp(-Math.abs(x - at) / w);
  const rough = (x: number, s: number) => Math.sin(x * 0.9 + s) * 0.28 + Math.sin(x * 2.3 + s * 3) * 0.12;
  ridge(-78, "#574583", (x) => Math.min(10.6, 2.6 + peak(x, -6, 10.4, 6.5) + peak(x, 25, 8, 8) + peak(x, -38, 9, 8)) + rough(x, 1) * 0.5);
  ridge(-70, "#3a3470", (x) => 2.3 + peak(x, 10, 4.6, 6) + peak(x, -20, 5.6, 7) + rough(x, 4));
  ridge(-60, "#23245a", (x) => 1.5 + peak(x, -12, 2.6, 5) + peak(x, 17, 3.2, 6) + rough(x, 2) * 0.9 + Math.abs(Math.sin(x * 1.7)) * 0.25);
  const village = Array.from({ length: 34 }, () => ({ x: (rnd() - 0.5) * 70, y: WATER + 0.3 + rnd() * 0.7, s: 0.5 + rnd() * 0.6 }));
  const dummy = new THREE.Object3D();
  const villageMesh = new THREE.InstancedMesh(quad, light("#ffb45e"), village.length);
  villageMesh.frustumCulled = false;
  village.forEach((v, i) => { dummy.position.set(v.x, v.y, -59); dummy.scale.setScalar(v.s); dummy.updateMatrix(); villageMesh.setMatrixAt(i, dummy.matrix); });
  lake.add(villageMesh);

  // Bale kambang: paviliun beratap joglo di atas air
  const bale = new THREE.Group();
  bale.position.set(0, WATER, -20.5);
  bale.scale.setScalar(0.86);
  lake.add(bale);
  const teak = matte("#8a4b2c"), dark = matte("#4a2527"), tiles = matte("#7c3038"), ridgeTile = matte("#b5653d");
  const box = (w: number, h: number, d: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  add(merge([box(3.3, 0.12, 2.5, 0, 0.46, 0), box(3.5, 0.07, 2.7, 0, 0.37, 0)]), teak, bale);
  const posts: THREE.BufferGeometry[] = [];
  for (const x of [-1.45, -0.62, 0.62, 1.45]) for (const z of [-1.05, 1.05]) {
    posts.push(new THREE.CylinderGeometry(0.055, 0.06, 0.6, 8).translate(x, 0.1, z));
    posts.push(new THREE.CylinderGeometry(0.05, 0.065, 1.5, 10).translate(x, 1.26, z));
    posts.push(box(0.17, 0.12, 0.17, x, 0.58, z));
  }
  add(merge(posts), teak, bale);
  const rails: THREE.BufferGeometry[] = [];
  for (const x of [-1.04, 1.04]) {
    rails.push(box(0.8, 0.05, 0.05, x, 0.9, 1.05));
    for (let i = 0; i < 6; i++) rails.push(box(0.03, 0.36, 0.03, x - 0.33 + i * 0.132, 0.7, 1.05));
  }
  rails.push(box(3.2, 0.12, 0.08, 0, 1.98, 1.06), box(3.2, 0.12, 0.08, 0, 1.98, -1.06));
  add(merge(rails), dark, bale);
  // Sekat belakang yang menyala dengan kisi kayu
  add(new THREE.PlaneGeometry(2.9, 1.42), flat("#ffbe68"), bale, 0, 1.24, -1);
  const lattice: THREE.BufferGeometry[] = [];
  for (let i = 0; i <= 12; i++) lattice.push(box(0.03, 1.42, 0.03, -1.45 + (i * 2.9) / 12, 1.24, -0.97));
  for (let i = 0; i <= 4; i++) lattice.push(box(2.9, 0.03, 0.03, 0, 0.55 + i * 0.345, -0.97));
  add(merge(lattice), dark, bale);
  const tier = (top: number, bottom: number, h: number, y: number, material: THREE.Material) => {
    const g = new THREE.CylinderGeometry(top * Math.SQRT2, bottom * Math.SQRT2, h, 4, 1).rotateY(Math.PI / 4).scale(1, 1, 0.78).toNonIndexed();
    g.computeVertexNormals();
    return add(g, material, bale, 0, y);
  };
  tier(1.2, 2.08, 0.46, 2.26, tiles);
  tier(2.1, 2.1, 0.06, 2.02, ridgeTile);
  tier(0.5, 1.14, 0.92, 2.94, tiles);
  tier(1.2, 1.2, 0.06, 2.49, ridgeTile);
  add(merge([box(1.12, 0.1, 0.12, 0, 3.44, 0), new THREE.ConeGeometry(0.07, 0.34, 8).translate(-0.54, 3.6, 0), new THREE.ConeGeometry(0.07, 0.34, 8).translate(0.54, 3.6, 0), new THREE.ConeGeometry(0.09, 0.42, 8).translate(0, 3.66, 0)]), ridgeTile, bale);
  const inside = new THREE.PointLight("#ffab55", 26, 12, 1.8);
  inside.position.set(0, WATER + 1.35, -20.2);
  const front = new THREE.PointLight("#ff9c4a", 8, 11, 1.7);
  front.position.set(0, WATER + 1.6, -14.4);
  const near = new THREE.PointLight("#ffc9b0", 9, 9, 1.5); // Menerangi teratai di depan.
  near.position.set(0, WATER + 2.4, -10.2);
  lake.add(inside, front, near);
  halo(light("#ff9a45", 0.75), bale, 6.4, 0, 1.2, -1.3);

  // Titian menuju paviliun dengan tiang lentera
  const planks: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 26; i++) planks.push(box(0.9, 0.05, 0.19, (rnd() - 0.5) * 0.03, WATER + 0.36, -19.4 + i * 0.22));
  add(merge(planks), teak, lake);
  const lampPosts: THREE.BufferGeometry[] = [], lamps: [number, number, number][] = [];
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
    const x = s * 0.53, z = -18.3 + i * 1.5;
    lampPosts.push(new THREE.CylinderGeometry(0.028, 0.035, 1.1, 7).translate(x, WATER + 0.4, z));
    lamps.push([x, WATER + 0.98, z]);
  }
  for (const x of [-1.66, 1.66]) for (const z of [-1.2, 1.2]) lamps.push([x, WATER + 1.42, -20.5 + z]);
  add(merge(lampPosts), dark, lake);

  // --- Lentera terbang dan terapung ---
  const warm = ramp([[0, "#fff6cf"], [0.3, "#ffd07a"], [0.7, "#f78d3a"], [1, "#c24a22"]]);
  const body = new THREE.LatheGeometry([[0.17, 0], [0.235, 0.16], [0.275, 0.36], [0.265, 0.5], [0.2, 0.6], [0.09, 0.645], [0.001, 0.655]].map(([x, y]) => new THREE.Vector2(x, y)), 14);
  tint(body, (_, y) => warm(y / 0.655));
  keep(body);
  const lanternMaterial = flat("#ffffff", { vertexColors: true, side: THREE.DoubleSide });
  const count = small ? 120 : 210;
  const flying = Array.from({ length: count }, (_, i) => {
    const depth = (i / count) ** 0.75;
    const z = -14 - depth * 42;
    const spread = small ? 3 + depth * 13 : 8 + depth * 24;
    let x = (rnd() - 0.5) * 2 * spread;
    if (depth < 0.22 && Math.abs(x) < 1.7) x = Math.sign(x || 1) * (1.7 + rnd() * 1.5); // Paviliun dan judul tetap terlihat.
    return { x, z, top: 8 + depth * 18, h: rnd(), v: 0.16 + rnd() * 0.16, s: 0.8 + rnd() * 0.6, a: rnd() * 6.3 };
  });
  const floating = Array.from({ length: small ? 18 : 34 }, () => {
    const z = -12.6 - rnd() * 14;
    const side = rnd() > 0.5 ? 1 : -1;
    return { x: side * (0.95 + rnd() * (small ? 2.4 : 7)), z, s: 0.5 + rnd() * 0.28, a: rnd() * 6.3 };
  });
  const total = flying.length + floating.length + lamps.length;
  const lanterns = new THREE.InstancedMesh(body, lanternMaterial, total);
  const halos = new THREE.InstancedMesh(quad, light("#ff8f3c", 0.62), total);
  lanterns.frustumCulled = halos.frustumCulled = false;
  lake.add(lanterns, halos);

  // --- Teratai di latar depan ---
  const padShape = new THREE.Shape();
  padShape.moveTo(0, 0);
  padShape.absarc(0, 0, 0.5, 0.25, Math.PI * 2 - 0.12, false);
  const pad = new THREE.ShapeGeometry(padShape, 22).rotateX(-Math.PI / 2);
  const petals: THREE.BufferGeometry[] = [];
  for (const [n, lean, length] of [[9, 1.12, 0.36], [8, 0.72, 0.34], [6, 0.34, 0.28]]) for (let i = 0; i < n; i++) {
    const g = new THREE.PlaneGeometry(0.17, length, 4, 6).translate(0, length / 2, 0);
    const p = g.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const v = p.getY(k) / length, u = p.getX(k);
      p.setXYZ(k, u * Math.sin(Math.PI * Math.min(1, 0.16 + v * 0.84)) ** 0.8, p.getY(k), u * u * 5 + v * v * -0.07);
    }
    g.computeVertexNormals();
    tint(g, (_, y) => new THREE.Color("#fff0dc").lerp(new THREE.Color("#e887b4"), y / length));
    petals.push(g.rotateX(lean).rotateY((i / n) * Math.PI * 2 + lean));
  }
  const bloomGeometry = merge(petals);
  const lotus = matte("#ffffff", true);
  lotus.color.setScalar(2); // Kelopak tetap cerah dalam cahaya malam.
  const padSpots: THREE.Matrix4[] = [], bloomSpots: THREE.Matrix4[] = [];
  for (let i = 0; i < (small ? 44 : 84); i++) {
    const z = -11.3 - rnd() ** 1.5 * 5.5;
    const side = i % 2 ? 1 : -1;
    const x = side * (0.75 + rnd() * (small ? 2.1 : 6.5));
    const s = 0.55 + rnd() * 0.75;
    dummy.position.set(x, WATER + 0.015 + i * 0.0006, z);
    dummy.rotation.set(0, rnd() * 6.3, 0);
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    padSpots.push(dummy.matrix.clone());
    if (i % 3 === 0) {
      dummy.position.set(x + (rnd() - 0.5) * 0.3, WATER + 0.05, z + 0.08);
      dummy.scale.setScalar(0.8 + rnd() * 0.5);
      dummy.updateMatrix();
      bloomSpots.push(dummy.matrix.clone());
    }
  }
  const plants = ([[pad, matte("#3f9a78"), padSpots], [bloomGeometry, lotus, bloomSpots]] as const).map(([geometry, material, spots]) => {
    const mesh = new THREE.InstancedMesh(keep(geometry), material, spots.length);
    spots.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.frustumCulled = false;
    lake.add(mesh);
    return mesh;
  });

  // Cahaya hangat yang memenuhi layar saat kamera menembus lentera.
  const flood = flat("#ffd894", { transparent: true, opacity: 0, depthTest: false, depthWrite: false });
  const floodMesh = new THREE.Mesh(quad, flood);
  floodMesh.position.z = -0.2;
  floodMesh.renderOrder = 10;
  camera.add(floodMesh);

  const state = { unfold: 0, travel: 0, rise: 0, scroll: 0 };
  let closedZ = START_Z;
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  const ease = (t: number) => 1 - (1 - t) ** 3;
  const clamp = (t: number) => Math.min(1, Math.max(0, t));

  function place(i: number, x: number, y: number, z: number, s: number, tiltZ: number, squash = 1, shine = 1) {
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, 0, tiltZ);
    dummy.scale.set(s, s * squash, s);
    dummy.updateMatrix();
    lanterns.setMatrixAt(i, dummy.matrix);
    dummy.position.set(x, y + 0.28 * s * squash, z - 0.3 * s);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(s * 2.5 * shine);
    dummy.updateMatrix();
    halos.setMatrixAt(i, dummy.matrix);
  }

  function pose(time: number) {
    const z = THREE.MathUtils.lerp(closedZ, END_Z, state.travel) - state.scroll * 1.6;
    const inLake = z < 1.1;
    cover.visible = z > -1;
    lake.visible = inLake;
    coverWater.visible = !inLake;
    flood.opacity = state.travel > 0 && state.travel < 1 ? clamp(1 - Math.abs(z - 1.1) / (inLake ? 3.6 : 3)) ** 1.4 : 0;
    floodMesh.visible = flood.opacity > 0;

    if (cover.visible) {
      const still = 1 - clamp(state.unfold * 3);
      const sway = reduced ? 0 : Math.sin(time * 0.8) * still;
      cover.rotation.set(0, Math.PI / PANELS + sway * 0.16, sway * 0.018);
      for (const { hinge, order } of panels) hinge.rotation.x = ease(clamp(state.unfold * 1.5 - order * 0.4)) * 1.72;
      const lift = ease(clamp(state.unfold * 1.4));
      topCap.position.y = lift * 5;
      base.position.y = -lift * 0.25;
      const pulse = reduced ? 1 : 1 + Math.sin(time * 1.6) * 0.04;
      coverHalo.scale.setScalar(9 * pulse + state.unfold * 3);
      core.scale.setScalar(1.5 + state.unfold * 5);
      (core.material as THREE.MeshBasicMaterial).opacity = clamp(state.unfold * 2);
      motes.forEach((m, i) => {
        dummy.position.set(m.x + Math.sin(time * 0.3 + m.a) * 0.3, ((m.y + time * 0.12 + 4) % 8) - 4, m.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(m.s * (0.7 + 0.3 * Math.sin(time * 1.4 + m.a)));
        dummy.updateMatrix();
        moteMesh.setMatrixAt(i, dummy.matrix);
      });
      moteMesh.instanceMatrix.needsUpdate = true;
    }

    pointer.sx += (pointer.x - pointer.sx) * 0.04;
    pointer.sy += (pointer.y - pointer.sy) * 0.04;
    const sway = 0.1 + 0.9 * Math.abs(state.travel * 2 - 1);
    const y = pointer.sy * 0.14 * sway + state.scroll * 4.6;
    camera.position.set(pointer.sx * 0.34 * sway, y, z);
    camera.lookAt(0, state.scroll * 5.8 + state.travel * 0.12, z - 10);

    if (inLake) {
      waterUniforms.time.value = time;
      waterUniforms.eye.value.copy(camera.position);
      const up = ease(state.rise);
      let i = 0;
      for (const f of flying) {
        const k = (f.h + (time * f.v) / f.top) % 1;
        const fade = Math.min(1, k * 9, (1 - k) * 9);
        place(i++, f.x + Math.sin(time * 0.28 + f.a) * 0.35, WATER + 0.1 + k * f.top * up, f.z, f.s * fade, Math.sin(time * 0.6 + f.a) * 0.07);
      }
      for (const f of floating) place(i++, f.x + Math.sin(time * 0.2 + f.a) * 0.1, WATER + Math.sin(time * 0.9 + f.a) * 0.018, f.z, f.s, Math.sin(time * 0.8 + f.a) * 0.03, 0.75);
      for (const [x, ly, lz] of lamps) place(i++, x, ly, lz, 0.4, 0, 1, 1 + (reduced ? 0 : Math.sin(time * 2.2 + x * 9 + lz) * 0.07));
      lanterns.instanceMatrix.needsUpdate = halos.instanceMatrix.needsUpdate = true;
    }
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
    floodMesh.scale.set(0.4 * Math.max(1, camera.aspect), 0.4, 1);
    closedZ = Math.max(START_Z, 1.4 + 1.75 / (Math.tan(Math.PI / 8) * camera.aspect)); // Lentera utuh di layar sempit.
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
  // Siapkan danau lebih dulu; tanpa ini layar tertahan saat kamera pertama kali menembus lentera.
  state.travel = 1;
  draw();
  state.travel = 0;
  draw();

  let timeline: gsap.core.Timeline | null = null;
  return {
    open(instant, done) {
      timeline?.kill();
      if (instant) {
        Object.assign(state, { unfold: 1, travel: 1, rise: 1 });
        draw();
        done();
        return;
      }
      gsap.ticker.lagSmoothing(0); // Durasi tetap sama di perangkat yang lambat.
      timeline = gsap.timeline()
        .to(state, { unfold: 1, duration: 2.4, ease: "power1.inOut" }, 0)
        .to(state, { travel: 1, duration: 4.4, ease: "power2.inOut" }, 0.7)
        .to(state, { rise: 1, duration: 4.2, ease: "none" }, 2.8)
        .call(done, undefined, 4.5);
    },
    close() {
      timeline?.kill();
      Object.assign(state, { unfold: 0, travel: 0, rise: 0, scroll: 0 });
      draw();
    },
    scroll(p) { state.scroll = p; if (!running) draw(); },
    dispose() {
      timeline?.kill();
      setRunning(false);
      sizes.disconnect();
      visibility.disconnect();
      removeEventListener("pointermove", move);
      [moteMesh, villageMesh, lanterns, halos, ...plants].forEach((mesh) => mesh.dispose());
      disposables.reverse().forEach((d) => d.dispose());
    },
  };
}
