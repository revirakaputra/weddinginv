// Adegan 3D "Tirai Beludru": tirai beludru tersibak, lalu kamera masuk ke balairung tempat pengantin berdansa.
// Semua bentuk dibuat dari kode, tanpa berkas gambar.
import * as THREE from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import gsap from "gsap";
import type { StageScene } from "../taman-kertas/PaperStage";
import { box, canvasTexture, merge, random } from "../taman-kertas/kit";
import { createCouple } from "./couple";

const START_Z = 10;
const END_Z = -5;
const GROUND = -2.2;
const CEILING = 6.4;
const BACK = -23;
const SIDE = 7.6;
const DANCE_Z = -11.6;

const softTexture = () => canvasTexture(128, 128, (ctx) => {
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  [[0, "ff"], [0.22, "8c"], [0.55, "26"], [1, "00"]].forEach(([at, a]) => g.addColorStop(at as number, `#ffffff${a}`));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
}, false);
/** Taman malam di balik jendela. */
const gardenTexture = () => canvasTexture(1024, 512, (ctx) => {
  const rnd = random(12);
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  [[0, "#10193d"], [0.55, "#2c4274"], [0.8, "#6c7ca3"], [1, "#39496a"]].forEach(([at, c]) => g.addColorStop(at as number, c as string));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 190; i++) {
    ctx.fillStyle = `rgba(255,246,220,${0.3 + rnd() * 0.7})`;
    ctx.fillRect(rnd() * 1024, rnd() * 270, 1.6, 1.6);
  }
  const moon = ctx.createRadialGradient(592, 130, 8, 592, 130, 130);
  moon.addColorStop(0, "#fff8df");
  moon.addColorStop(0.2, "#fff3cf");
  moon.addColorStop(0.24, "#cfd9f066");
  moon.addColorStop(1, "#cfd9f000");
  ctx.fillStyle = moon;
  ctx.fillRect(440, 0, 310, 290);
  for (const [base, color, n] of [[360, "#24385a", 70], [420, "#172842", 60], [480, "#0e1a2c", 50]] as const) {
    ctx.fillStyle = color;
    ctx.fillRect(0, base, 1024, 512);
    for (let i = 0; i < n; i++) {
      ctx.beginPath();
      ctx.ellipse(rnd() * 1024, base, 18 + rnd() * 26, 22 + rnd() * 46, 0, 0, 7);
      ctx.fill();
    }
  }
  for (let i = 0; i < 46; i++) {
    const x = rnd() * 1024, y = 380 + rnd() * 110, r = 2 + rnd() * 5;
    ctx.fillStyle = `rgba(255,205,120,${0.35 + rnd() * 0.5})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 7);
    ctx.fill();
  }
}, false);
/** Lantai marmer: papan catur krem dan marun dengan urat halus. */
const marbleTexture = () => canvasTexture(1024, 1024, (ctx) => {
  const rnd = random(77);
  for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) {
    const x = a * 256, y = b * 256, dark = (a + b) % 2 === 1;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, 256, 256);
    ctx.clip();
    ctx.fillStyle = dark ? "#3d101b" : "#cdb295";
    ctx.fillRect(x, y, 256, 256);
    for (let i = 0; i < 9; i++) {
      ctx.strokeStyle = dark ? `rgba(226,170,150,${0.08 + rnd() * 0.16})` : `rgba(150,112,86,${0.08 + rnd() * 0.17})`;
      ctx.lineWidth = 0.8 + rnd() * 2.6;
      ctx.beginPath();
      let px = x + rnd() * 256, py = y;
      ctx.moveTo(px, py);
      while (py < y + 256) { px += (rnd() - 0.5) * 70; py += 18 + rnd() * 30; ctx.lineTo(px, py); }
      ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = "#c79a5a";
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, 256, 256);
  }
});

function archShape(w: number, h: number) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(w / 2, 0);
  s.lineTo(w / 2, h - w / 2);
  s.absarc(0, h - w / 2, w / 2, 0, Math.PI, false);
  s.closePath();
  return s;
}
/** Bingkai mengikuti tepi lengkung. */
function archFrame(w: number, h: number, t: number, depth: number) {
  const outer = archShape(w + t * 2, h + t);
  outer.holes.push(archShape(w, h));
  return new THREE.ExtrudeGeometry(outer, { depth, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 2, curveSegments: 28 });
}

export function createVelvetBallroom(canvas: HTMLCanvasElement, reduced: boolean): StageScene {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  const small = Math.min(innerWidth, innerHeight) < 600;
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.6 : 2));
  renderer.shadowMap.enabled = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.98;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#150509");
  const camera = new THREE.PerspectiveCamera(45, 1, 0.05, 90);
  const rnd = random(19);
  const disposables: { dispose(): void }[] = [renderer];
  const keep = <T extends { dispose(): void }>(d: T) => { disposables.push(d); return d; };
  const dummy = new THREE.Object3D();

  // Pantulan lembut untuk emas, kristal, dan marmer
  const pmrem = new THREE.PMREMGenerator(renderer);
  const studio = new RoomEnvironment();
  scene.environment = keep(pmrem.fromScene(studio, 0.04)).texture;
  scene.environmentIntensity = 0.2;
  studio.dispose();
  pmrem.dispose();

  const matte = (o: THREE.MeshPhysicalMaterialParameters) => keep(new THREE.MeshPhysicalMaterial({ roughness: 0.85, side: THREE.DoubleSide, ...o }));
  const gold = matte({ color: "#e3ae55", metalness: 1, roughness: 0.28, envMapIntensity: 2.6 });
  const plaster = matte({ color: "#c9a98c" });
  const panelMaterial = matte({ color: "#b08c6f" });
  const velvet = (color: string) => matte({ color, roughness: 0.95, sheen: 0.6, sheenColor: new THREE.Color("#d9485c"), sheenRoughness: 0.45 });
  const red = velvet("#5e0a1c");
  function add(geometry: THREE.BufferGeometry, material: THREE.Material, parent: THREE.Object3D = scene, x = 0, y = 0, z = 0, cast = true) {
    const mesh = new THREE.Mesh(keep(geometry), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  const soft = keep(softTexture());
  const glowMaterial = (color: string, opacity: number) => keep(new THREE.SpriteMaterial({ map: soft, color, opacity, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  function glow(material: THREE.SpriteMaterial, size: number, parent: THREE.Object3D, x: number, y: number, z: number) {
    const s = new THREE.Sprite(material);
    s.position.set(x, y, z);
    s.scale.setScalar(size);
    parent.add(s);
    return s;
  }

  // --- Tirai depan ---
  const stage = new THREE.Group();
  scene.add(stage);
  const CW = 9.5, TOP = 5.4, COLS = small ? 230 : 300, ROWS = 30;
  const curtains = [-1, 1].map((side) => {
    const g = new THREE.PlaneGeometry(1, 1, COLS, ROWS);
    const colors = new Float32Array(g.attributes.position.count * 3);
    const uv = g.attributes.uv;
    const base = new THREE.Color("#ffffff"), trim = new THREE.Color("#ffb52e").multiplyScalar(2.6);
    for (let i = 0; i < uv.count; i++) (uv.getX(i) < 0.011 || (uv.getY(i) > 0.035 && uv.getY(i) < 0.07) ? trim : base).toArray(colors, i * 3);
    g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    const mesh = add(g, matte({ color: "#5e0a1c", roughness: 0.95, sheen: 0.7, sheenColor: new THREE.Color("#d9485c"), sheenRoughness: 0.45, vertexColors: true }), stage);
    mesh.frustumCulled = false;
    return { g, side };
  });
  function drape(open: number, time: number) {
    for (const { g, side } of curtains) {
      const p = g.attributes.position;
      const half = reduced ? 0 : time;
      for (let i = 0; i < p.count; i++) {
        const u = (i % (COLS + 1)) / COLS, t = Math.floor(i / (COLS + 1)) / ROWS; // u: tengah ke tepi, t: atas ke bawah
        // Bagian bawah tertarik lebih dulu, lalu terikat setinggi dua pertiga tirai.
        const local = THREE.MathUtils.smoothstep(open * 1.5 - (1 - t) * 0.5, 0, 1);
        const tie = Math.exp(-(((t - 0.6) / 0.2) ** 2));
        const inner = local * (4.1 + tie * 1.9 + t * 0.5);
        const x = THREE.MathUtils.lerp(inner, CW, u);
        const gather = 1 - inner / CW;
        const deep = 0.2 + 0.14 * local * (1 - tie * 0.55);
        const k = u * CW * 8.4;
        const z = Math.sin(k + Math.sin(u * 23) * 0.8) * deep + Math.sin(k * 0.31 + 1.7) * 0.12
          + Math.sin(half * 0.9 + u * 7 + t * 2) * 0.035 * t * gather + Math.sin(open * Math.PI) * Math.sin(u * 9 - time * 4 + t * 3) * 0.12 * t;
        p.setXYZ(i, side * (x - (u === 0 ? 0.02 * (1 - local) : 0)), TOP - t * (TOP - GROUND - 0.03) + local * (1 - Math.cos((t - 0.3) * 2)) * 0.06, z);
      }
      p.needsUpdate = true;
      g.computeVertexNormals();
    }
  }
  // Lambrekin bergelombang di atas tirai
  const swags: THREE.BufferGeometry[] = [], fringes: THREE.BufferGeometry[] = [];
  for (let i = -5; i <= 5; i++) {
    const g = new THREE.PlaneGeometry(1.95, 1, 30, 12);
    const p = g.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const u = p.getX(k) / 1.95, t = 0.5 - p.getY(k), sag = 0.35 + 0.95 * Math.cos(u * Math.PI);
      p.setXYZ(k, i * 1.8 + u * 1.95 * (1 - t * 0.12), TOP - t * sag, 0.5 + Math.cos(u * Math.PI) * 0.2 * t + Math.sin(t * 15 - Math.abs(u) * 5) * 0.06);
    }
    g.computeVertexNormals();
    swags.push(g);
    const edge = new THREE.CatmullRomCurve3(Array.from({ length: 15 }, (_, k) => {
      const u = k / 14 - 0.5;
      return new THREE.Vector3(i * 1.8 + u * 1.95 * 0.88, TOP - (0.35 + 0.95 * Math.cos(u * Math.PI)), 0.52 + Math.cos(u * Math.PI) * 0.2);
    }));
    fringes.push(new THREE.TubeGeometry(edge, 28, 0.028, 6));
    for (let k = 0; k < 26; k++) { const q = edge.getPoint((k + 0.5) / 26); fringes.push(new THREE.ConeGeometry(0.02, 0.17, 4).rotateX(Math.PI).translate(q.x, q.y - 0.1, q.z)); }
  }
  add(merge(swags), red, stage);
  add(merge(fringes), gold, stage);

  // Lambang emas: karangan daun dan dua cincin yang bertaut, terbelah bersama tirai
  const crest = [-1, 1].map((side) => {
    const g = new THREE.Group();
    stage.add(g);
    const leaves: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 15; i++) {
      const a = -Math.PI / 2 + 0.12 + (i / 14) * (Math.PI - 0.42);
      for (const s of [-1, 1]) {
        const leaf = new THREE.SphereGeometry(1, 10, 8).scale(0.052, 0.165, 0.022).translate(0, 0.13, 0).rotateX(0.25).rotateZ(a + (side > 0 ? 0 : 0) + s * 0.55);
        leaves.push(leaf.translate(Math.cos(a) * 1.02, Math.sin(a) * 1.02, 0));
      }
      leaves.push(new THREE.SphereGeometry(0.026, 8, 6).translate(Math.cos(a) * 1.16, Math.sin(a) * 1.16, 0.04));
    }
    leaves.push(new THREE.TorusGeometry(1.02, 0.016, 8, 50, Math.PI - 0.3).rotateZ(-Math.PI / 2));
    const wreath = merge(leaves);
    if (side < 0) {
      // Cerminkan titik dan urutan segitiganya
      const p = wreath.attributes.position, n = wreath.attributes.normal;
      for (let i = 0; i < p.count; i++) { p.setX(i, -p.getX(i)); n.setX(i, -n.getX(i)); }
    }
    add(wreath, gold, g);
    const ring = add(new THREE.TorusGeometry(0.36, 0.045, 18, 72), gold, g, side * 0.21, side * 0.03, 0.06);
    ring.rotation.set(0, side * 0.42, 0);
    if (side > 0) add(new THREE.OctahedronGeometry(0.1, 1).scale(1, 0.85, 1), matte({ color: "#ffffff", roughness: 0.02, metalness: 0.1, envMapIntensity: 7, flatShading: true }), g, 0.21, 0.5, 0.06);
    g.position.set(0, 0.1, 0.5);
    return { g, side };
  });
  // Tali pengikat berumbai
  const ties = [-1, 1].map((side) => {
    const g = new THREE.Group();
    add(merge([
      new THREE.TorusGeometry(0.5, 0.06, 10, 30).rotateX(Math.PI / 2).rotateZ(side * 0.3).scale(1.6, 1, 0.75), new THREE.SphereGeometry(0.11, 14, 10).translate(-side * 0.75, -0.2, 0.2),
      new THREE.CylinderGeometry(0.07, 0.16, 0.75, 14).translate(-side * 0.75, -0.66, 0.2),
    ]), gold, g);
    g.position.y = TOP - 0.6 * (TOP - GROUND);
    stage.add(g);
    return { g, side };
  });

  // --- Lantai marmer yang memantul ---
  const mirror = new Reflector(keep(new THREE.PlaneGeometry(2 * SIDE + 6, 40)), { textureWidth: small ? 420 : 900, textureHeight: small ? 720 : 620, clipBias: 0.002, multisample: small ? 0 : 4 });
  mirror.rotation.x = -Math.PI / 2;
  mirror.position.set(0, GROUND, -5);
  scene.add(mirror);
  disposables.push(mirror);
  const marble = keep(marbleTexture());
  marble.repeat.set(2.6, 5);
  const floor = add(new THREE.PlaneGeometry(2 * SIDE + 6, 40), matte({ map: marble, roughness: 0.32, transparent: true, opacity: 0.86, side: THREE.FrontSide, envMapIntensity: 0.4 }), scene, 0, GROUND + 0.004, -5, false);
  floor.rotation.x = -Math.PI / 2;

  // --- Balairung ---
  const hall = new THREE.Group();
  scene.add(hall);
  const golds: THREE.BufferGeometry[] = [], whites: THREE.BufferGeometry[] = [], panels: THREE.BufferGeometry[] = [], drapes: THREE.BufferGeometry[] = [];
  const wall = new THREE.Shape();
  wall.moveTo(-SIDE, GROUND);
  wall.lineTo(SIDE, GROUND);
  wall.lineTo(SIDE, CEILING);
  wall.lineTo(-SIDE, CEILING);
  wall.closePath();
  const windows: [number, number, number, number][] = [[0, 3.1, 6.3, GROUND + 0.16], [-4.9, 2.1, 5.2, GROUND + 0.75], [4.9, 2.1, 5.2, GROUND + 0.75]];
  for (const [x, w, h, y] of windows) {
    wall.holes.push(new THREE.Path(archShape(w, h).getPoints(28).map((p) => p.add(new THREE.Vector2(x, y)))));
    golds.push(archFrame(w, h, 0.09, 0.1).translate(x, y, BACK));
    whites.push(archFrame(w + 0.22, h + 0.11, 0.26, 0.07).translate(x, y, BACK));
    const straight = h - w / 2;
    for (let i = 1; i < 4; i++) golds.push(box(i === 2 ? 0.09 : 0.04, straight, 0.06, x - w / 2 + (i * w) / 4, y + straight / 2, BACK - 0.05));
    for (let k = 1; k * 0.95 < straight; k++) golds.push(box(w, 0.035, 0.05, x, y + k * 0.95, BACK - 0.05));
    golds.push(box(w, 0.08, 0.08, x, y + straight, BACK - 0.04));
    for (let k = 1; k < 6; k++) golds.push(box(0.035, w / 2, 0.05, 0, w / 4, 0).rotateZ((k / 6 - 0.5) * Math.PI).translate(x, y + straight, BACK - 0.05));
    golds.push(new THREE.TorusGeometry(w * 0.2, 0.02, 6, 24, Math.PI).translate(x, y + straight, BACK - 0.05));
    // Tirai jendela yang terikat
    for (const s of [-1, 1]) {
      const g = new THREE.PlaneGeometry(1, 1, 46, 20), p = g.attributes.position;
      const height = h + 0.35;
      for (let i = 0; i < p.count; i++) {
        const u = p.getX(i) + 0.5, t = 0.5 - p.getY(i), tie = Math.exp(-(((t - 0.62) / 0.2) ** 2));
        p.setXYZ(i, x + s * (w / 2 + 0.34 - u * (0.78 + 0.25 * (1 - t) - tie * 0.42)), y + height - t * (height + y - GROUND - 0.04), BACK + 0.26 + Math.sin(u * 30) * 0.075 * (1 - tie * 0.5));
      }
      g.computeVertexNormals();
      drapes.push(g);
      golds.push(new THREE.TorusGeometry(0.22, 0.03, 8, 20).rotateX(Math.PI / 2).translate(x + s * (w / 2 + 0.12), y + height - 0.62 * (height + y - GROUND), BACK + 0.26));
    }
    golds.push(new THREE.CylinderGeometry(0.045, 0.045, w + 1.2, 10).rotateZ(Math.PI / 2).translate(x, y + h + 0.36, BACK + 0.26));
    for (const s of [-1, 1]) golds.push(new THREE.SphereGeometry(0.1, 14, 10).translate(x + s * (w / 2 + 0.64), y + h + 0.36, BACK + 0.26));
  }
  add(new THREE.ShapeGeometry(wall, 20), plaster, hall, 0, 0, BACK, false);
  const garden = keep(gardenTexture());
  add(new THREE.PlaneGeometry(22, 11), keep(new THREE.MeshBasicMaterial({ map: garden, toneMapped: false })), hall, 0, 2.4, BACK - 2.5, false);
  // Dinding samping dengan cermin lengkung dan pilaster
  const bays = [-19.4, -14.6, -9.8, -5];
  for (const s of [-1, 1]) {
    const side = add(new THREE.PlaneGeometry(28, CEILING - GROUND), plaster, hall, s * SIDE, (CEILING + GROUND) / 2, BACK + 14, false);
    side.rotation.y = -s * Math.PI / 2;
    const place = (g: THREE.BufferGeometry, z: number, inset: number) => g.rotateY(-s * Math.PI / 2).translate(s * (SIDE - inset), 0, z);
    for (const z of bays) {
      golds.push(place(archFrame(2, 5, 0.1, 0.09).translate(0, GROUND + 1.2, 0), z, 0));
      panels.push(place(new THREE.ShapeGeometry(archShape(2, 5), 24).translate(0, GROUND + 1.2, 0.03), z, 0));
      golds.push(place(box(2.2, 0.05, 0.05, 0, GROUND + 0.92, 0), z, 0.02), place(box(2.2, 0.05, 0.05, 0, GROUND + 0.34, 0), z, 0.02));
    }
  }
  // Pilaster beralur di dinding belakang dan samping
  function pilaster(x: number, z: number, ry: number) {
    const parts = [box(0.62, 0.5, 0.2, 0, GROUND + 0.25, 0.1), box(0.46, 7, 0.14, 0, GROUND + 4, 0.07), ...[-0.14, -0.045, 0.045, 0.14].map((dx) => box(0.035, 6.6, 0.05, dx, GROUND + 4, 0.15))];
    const caps = [box(0.6, 0.06, 0.22, 0, GROUND + 0.53, 0.1), box(0.6, 0.1, 0.24, 0, GROUND + 7.5, 0.1), box(0.7, 0.07, 0.3, 0, GROUND + 7.75, 0.12),
      ...[-1, 1].map((s) => new THREE.TorusGeometry(0.1, 0.035, 8, 18).translate(s * 0.24, GROUND + 7.62, 0.22)), new THREE.SphereGeometry(0.09, 12, 8).scale(1, 1.2, 0.6).translate(0, GROUND + 7.62, 0.22)];
    parts.forEach((g) => whites.push(g.rotateY(ry).translate(x, 0, z)));
    caps.forEach((g) => golds.push(g.rotateY(ry).translate(x, 0, z)));
  }
  for (const x of [-7.1, -2.75, 2.75, 7.1]) pilaster(x, BACK, 0);
  for (const s of [-1, 1]) for (const z of [-21.8, -17, -12.2, -7.4, -2.8]) pilaster(s * SIDE, z, -s * Math.PI / 2);
  // Lis langit-langit dan plafon
  for (const [y, d] of [[CEILING - 0.14, 0.34], [CEILING - 0.42, 0.2]]) {
    whites.push(box(2 * SIDE, 0.16, d, 0, y, BACK + d / 2));
    for (const s of [-1, 1]) whites.push(box(d, 0.16, 26, s * (SIDE - d / 2), y, BACK + 13));
  }
  golds.push(box(2 * SIDE, 0.04, 0.06, 0, CEILING - 0.55, BACK + 0.1), box(2 * SIDE, 0.05, 0.07, 0, GROUND + 0.16, BACK + 0.05));
  for (const s of [-1, 1]) golds.push(box(0.06, 0.04, 26, s * (SIDE - 0.1), CEILING - 0.55, BACK + 13), box(0.07, 0.05, 26, s * (SIDE - 0.05), GROUND + 0.16, BACK + 13));
  const roof = add(new THREE.PlaneGeometry(2 * SIDE, 28), panelMaterial, hall, 0, CEILING, BACK + 14, false);
  roof.rotation.x = Math.PI / 2;
  for (const r of [1.3, 2.5, 4.6]) golds.push(new THREE.TorusGeometry(r, 0.045, 8, 80).rotateX(Math.PI / 2).translate(0, CEILING - 0.03, -16.5));
  for (let i = 0; i < 16; i++) golds.push(box(1.9, 0.03, 0.05, 3.55, CEILING - 0.03, 0).rotateY((i / 16) * Math.PI * 2).translate(0, 0, -16.5));
  add(merge(whites), matte({ color: "#e2c8ab" }), hall, 0, 0, 0, false);
  add(merge(golds), gold, hall, 0, 0, 0, false);
  add(merge(panels), matte({ color: "#b9a6a0", metalness: 0.85, roughness: 0.22, envMapIntensity: 1.4 }), hall, 0, 0, 0, false);
  add(merge(drapes), velvet("#540a1b"), hall, 0, 0, 0, false);

  // --- Lampu gantung kristal ---
  const chandelier = new THREE.Group();
  chandelier.position.set(0, 2.05, -16.5);
  hall.add(chandelier);
  const frame: THREE.BufferGeometry[] = [new THREE.CylinderGeometry(0.025, 0.025, 4.6, 8).translate(0, 2.9, 0), new THREE.SphereGeometry(0.2, 20, 14).scale(1, 1.3, 1).translate(0, 0.5, 0), new THREE.SphereGeometry(0.13, 16, 12).translate(0, -0.55, 0), new THREE.CylinderGeometry(0.06, 0.1, 1.2, 12)];
  const crystals: THREE.Matrix4[] = [], candles: THREE.BufferGeometry[] = [], flames: THREE.Vector3[] = [];
  const crystal = (x: number, y: number, z: number, s: number) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, rnd() * 6.3, 0);
    dummy.scale.set(s, s * 1.7, s);
    dummy.updateMatrix();
    crystals.push(dummy.matrix.clone());
  };
  for (const [radius, y, count] of [[1.3, -0.12, 14], [0.78, 0.42, 9]] as const) {
    frame.push(new THREE.TorusGeometry(radius, 0.028, 8, 72).rotateX(Math.PI / 2).translate(0, y, 0));
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2, x = Math.cos(a) * radius, z = Math.sin(a) * radius;
      const arm = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, y - 0.1, 0), new THREE.Vector3(x * 0.6, y - 0.42, z * 0.6), new THREE.Vector3(x, y, z));
      frame.push(new THREE.TubeGeometry(arm, 14, 0.016, 5), new THREE.CylinderGeometry(0.06, 0.025, 0.05, 10).translate(x, y + 0.04, z));
      candles.push(new THREE.CylinderGeometry(0.022, 0.024, 0.2, 8).translate(x, y + 0.16, z));
      flames.push(new THREE.Vector3(x, y + 0.31, z));
      const b = ((i + 1) / count) * Math.PI * 2;
      for (let k = 0; k < 8; k++) { // untaian kristal di antara lengan
        const t = k / 8, w = a + (b - a) * t;
        crystal(Math.cos(w) * radius, y - 0.05 - Math.sin(t * Math.PI) * 0.17, Math.sin(w) * radius, 0.019);
      }
      crystal(x, y - 0.17, z, 0.046);
    }
  }
  for (let i = 0; i < 26; i++) for (let k = 0; k < 11; k++) { // untaian dari mahkota ke cincin besar
    const a = (i / 26) * Math.PI * 2, t = k / 10, r = 0.2 + (1.3 - 0.2) * t ** 1.6;
    crystal(Math.cos(a) * r, 1.15 - t * 1.22 - Math.sin(t * Math.PI) * 0.12, Math.sin(a) * r, 0.021);
  }
  for (let ring = 0; ring < 5; ring++) for (let i = 0; i < 22 - ring * 4; i++) { // keranjang bawah
    const a = (i / (22 - ring * 4)) * Math.PI * 2, r = 0.95 * Math.cos((ring / 5) * 1.45);
    crystal(Math.cos(a) * r, -0.22 - Math.sin((ring / 5) * 1.5) * 0.55, Math.sin(a) * r, 0.042);
  }
  crystal(0, -0.86, 0, 0.1);
  add(merge(frame), gold, chandelier, 0, 0, 0, false);
  const wax = keep(new THREE.MeshBasicMaterial({ color: "#ffe9c2" }));
  add(merge(candles), wax, chandelier, 0, 0, 0, false);
  const gems = new THREE.InstancedMesh(keep(new THREE.OctahedronGeometry(1, 0)), matte({ color: "#fff6e6", metalness: 0.15, roughness: 0.03, envMapIntensity: 6, flatShading: true, emissive: "#ffcf8a", emissiveIntensity: 0.35 }), crystals.length);
  crystals.forEach((m, i) => gems.setMatrixAt(i, m));
  keep(gems);
  chandelier.add(gems);
  const halo = glowMaterial("#ffb45e", 0.5), core = glowMaterial("#fff0c4", 1), big = glowMaterial("#ffb056", 0.26);
  for (const f of flames) { glow(halo, 0.55, chandelier, f.x, f.y, f.z); glow(core, 0.15, chandelier, f.x, f.y, f.z); }
  glow(big, 6.5, chandelier, 0, 0, 0.4);

  // Lampu dinding dengan tiga lilin
  const sconceGold: THREE.BufferGeometry[] = [], sconceWax: THREE.BufferGeometry[] = [];
  function sconce(x: number, z: number, nx: number, nz: number) {
    const y = GROUND + 3.5;
    for (const i of [-1, 0, 1]) {
      const px = x + nx * 0.34 + nz * i * 0.24, pz = z + nz * 0.34 - nx * i * 0.24, py = y + (i ? 0 : 0.12);
      sconceGold.push(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(x, y - 0.2, z), new THREE.Vector3((x + px) / 2 + nx * 0.1, y - 0.35, (z + pz) / 2 + nz * 0.1), new THREE.Vector3(px, py, pz)), 10, 0.016, 5), new THREE.CylinderGeometry(0.055, 0.025, 0.05, 10).translate(px, py + 0.02, pz));
      sconceWax.push(new THREE.CylinderGeometry(0.022, 0.024, 0.2, 8).translate(px, py + 0.14, pz));
      glow(core, 0.17, hall, px, py + 0.3, pz);
    }
    sconceGold.push(new THREE.SphereGeometry(0.15, 14, 10).scale(1, 1.7, 1).translate(x, y - 0.15, z));
    glow(halo, 1.9, hall, x + nx * 0.36, y + 0.3, z + nz * 0.36);
  }
  for (const x of [-2.75, 2.75]) sconce(x, BACK + 0.2, 0, 1);
  for (const s of [-1, 1]) for (const z of [-17, -12.2, -7.4]) sconce(s * (SIDE - 0.2), z, -s, 0);
  add(merge(sconceGold), gold, hall, 0, 0, 0, false);
  add(merge(sconceWax), wax, hall, 0, 0, 0, false);

  // Vas mawar di tepi ruang dansa
  const vases: THREE.BufferGeometry[] = [], roses: THREE.Matrix4[] = [], roseColors: THREE.Color[] = [];
  for (const [x, z, s] of [[-2.55, -19.6, 1], [2.55, -19.6, 1], [-4.6, -14.6, 1.2], [4.6, -14.6, 1.2], [-5.6, -9.6, 1.3], [5.6, -9.6, 1.3]]) {
    vases.push(new THREE.LatheGeometry([[0, 0], [0.26, 0], [0.24, 0.07], [0.09, 0.16], [0.09, 0.8], [0.2, 0.95], [0.27, 1.15], [0.2, 1.36], [0.25, 1.44]].map(([a, b]) => new THREE.Vector2(a * s, b * s)), 24).translate(x, GROUND, z));
    for (let i = 0; i < (small ? 34 : 60); i++) {
      const a = i * 2.4, v = 1 - (i / 60) * 1.25, r = Math.sqrt(Math.max(0, 1 - v * v));
      dummy.position.set(x + Math.cos(a) * r * 0.5 * s, GROUND + (1.72 + v * 0.42) * s, z + Math.sin(a) * r * 0.5 * s);
      dummy.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
      dummy.scale.setScalar((0.1 + rnd() * 0.045) * s);
      dummy.updateMatrix();
      roses.push(dummy.matrix.clone());
      roseColors.push(new THREE.Color(["#a3162f", "#fff0e2", "#d8576a", "#f3b9b0", "#7c1026"][Math.floor(rnd() * 5)]));
    }
  }
  add(merge(vases), gold, hall);
  // Mawar: kelopak melingkar yang mengecil ke tengah
  const rose = merge([0, 1, 2].flatMap((layer) => Array.from({ length: 5 - layer }, (_, i) => new THREE.SphereGeometry(0.62 - layer * 0.14, 8, 6, 0, 2.1, 0.5, 1.5).rotateY((i / (5 - layer)) * Math.PI * 2 + layer * 0.5).translate(0, layer * 0.16, 0).scale(1.25 - layer * 0.12, 1, 1.25 - layer * 0.12))));
  const bouquet = new THREE.InstancedMesh(keep(rose), matte({ color: "#ffffff", roughness: 0.8 }), roses.length);
  roses.forEach((m, i) => { bouquet.setMatrixAt(i, m); bouquet.setColorAt(i, roseColors[i]); });
  bouquet.castShadow = true;
  keep(bouquet);
  hall.add(bouquet);

  // --- Pengantin ---
  const couple = createCouple(keep, small);
  couple.group.scale.setScalar(1.27);
  hall.add(couple.group);

  // --- Cahaya ---
  const ambient = new THREE.HemisphereLight("#ffe9cf", "#6a2c33", 1);
  const curtainLight = new THREE.DirectionalLight("#ffd9ae", 2.6);
  curtainLight.position.set(-7, 5, 4);
  curtainLight.target.position.set(0.5, 0, 0);
  const key = new THREE.SpotLight("#ffe2b8", 0, 26, 0.5, 0.75, 1.1);
  key.position.set(-3.4, 5.6, -5.5);
  key.target.position.set(0, GROUND + 1, DANCE_Z);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(small ? 1024 : 2048);
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  key.shadow.radius = 6;
  Object.assign(key.shadow.camera, { near: 2, far: 18 });
  const rim = new THREE.SpotLight("#a9c4ff", 0, 24, 0.5, 0.8, 1.1); // cahaya bulan dari jendela
  rim.position.set(3.2, 3.6, -20);
  rim.target.position.set(0, GROUND + 1, DANCE_Z);
  const lustre = new THREE.PointLight("#ffc27a", 0, 26, 1.1);
  lustre.position.set(0, 1.3, -16.2);
  scene.add(ambient, curtainLight, curtainLight.target, key, key.target, rim, rim.target, lustre);
  // Berkas cahaya lembut ke lantai dansa
  const pool = new THREE.Mesh(keep(new THREE.PlaneGeometry(5.6, 5.6).rotateX(-Math.PI / 2)), keep(new THREE.MeshBasicMaterial({ map: soft, color: "#ffc987", transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false })));
  pool.position.set(0, GROUND + 0.012, DANCE_Z);
  hall.add(pool);

  // Debu emas yang melayang
  const motes = small ? 70 : 130;
  const dustAt = Array.from({ length: motes }, () => ({ x: (rnd() - 0.5) * 9, y: rnd() * 6.5, z: -8 - rnd() * 12, v: 0.06 + rnd() * 0.12, a: rnd() * 6.3 }));
  const dust = new THREE.BufferGeometry();
  dust.setAttribute("position", new THREE.BufferAttribute(new Float32Array(motes * 3), 3));
  const dustPoints = new THREE.Points(keep(dust), keep(new THREE.PointsMaterial({ map: soft, color: "#ffd48c", size: 0.1, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending })));
  dustPoints.frustumCulled = false;
  hall.add(dustPoints);

  const state = { part: 0, travel: 0, scroll: 0 };
  let closedZ = START_Z;
  let narrow = 1;
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };

  function pose(time: number) {
    const t = reduced ? 3.2 : time;
    const z = THREE.MathUtils.lerp(closedZ, END_Z, state.travel) - state.scroll * 2.2;
    stage.visible = z > -0.9;
    hall.visible = state.part > 0;
    if (stage.visible) {
      drape(state.part, time);
      const edge = THREE.MathUtils.smoothstep(state.part * 1.5 - 0.24, 0, 1) * 5.4;
      for (const { g, side } of crest) {
        g.position.x = side * edge;
        g.position.z = 0.5 + Math.sin(state.part * Math.PI) * 0.3;
        g.rotation.y = -side * state.part * 0.9 + Math.sin(t * 0.7) * 0.05 * (1 - state.part);
      }
      for (const { g, side } of ties) {
        g.visible = state.part > 0.55;
        g.position.x = side * 7;
        g.scale.setScalar(THREE.MathUtils.smoothstep(state.part, 0.55, 0.9));
      }
    }
    const inside = THREE.MathUtils.smoothstep(state.part, 0.05, 0.7);
    const flicker = reduced ? 1 : 1 + (Math.sin(t * 9) + Math.sin(t * 14.3 + 1)) * 0.018;
    ambient.intensity = 0.4 + inside * 0.12;
    curtainLight.intensity = stage.visible ? 2.9 * (1 - 0.55 * inside) : 0;
    key.intensity = 62 * inside;
    rim.intensity = 95 * inside;
    lustre.intensity = 21 * inside * flicker;
    halo.opacity = 0.5 * flicker;
    big.opacity = 0.26 * flicker;

    if (hall.visible) {
      const twirl = couple.update(t);
      const a = t * 0.62;
      couple.group.position.set(Math.sin(a * 0.7) * 0.34 * narrow, GROUND + 0.01, DANCE_Z + Math.cos(a * 0.7) * 0.4);
      couple.group.rotation.y = 1.15 - a - twirl * 0.2;
      pool.position.x = couple.group.position.x;
      pool.position.z = couple.group.position.z;
      const p = dust.attributes.position;
      dustAt.forEach((d, i) => p.setXYZ(i, d.x + Math.sin(t * 0.3 + d.a) * 0.5, GROUND + ((d.y + t * d.v) % 6.5), d.z + Math.cos(t * 0.25 + d.a) * 0.4));
      p.needsUpdate = true;
      chandelier.rotation.y = t * 0.03;
    }
    pointer.sx += (pointer.x - pointer.sx) * 0.04;
    pointer.sy += (pointer.y - pointer.sy) * 0.04;
    const sway = 0.15 + 0.85 * Math.abs(state.travel * 2 - 1);
    const drift = reduced ? 0 : Math.sin(t * 0.22) * 0.35 * state.travel * narrow;
    camera.position.set(pointer.sx * 0.4 * sway + drift, pointer.sy * 0.16 * sway - state.travel * 0.25 - state.scroll * 0.4, z);
    camera.lookAt(drift * 0.25, -0.05 - state.scroll * 0.6, z - 10);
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
    narrow = Math.min(1, camera.aspect);
    closedZ = Math.max(START_Z, 0.6 + 1.55 / (Math.tan(Math.PI / 8) * camera.aspect)); // Lambang utuh di layar sempit.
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
  // Siapkan balairung lebih dulu supaya pembukaan tidak tersendat.
  state.part = 0.6;
  draw();
  state.part = 0;
  draw();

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
        .to(state, { part: 1, duration: 3.1, ease: "sine.inOut" }, 0)
        .to(state, { travel: 1, duration: 4.2, ease: "power2.inOut" }, 1.1)
        .call(done, undefined, 4.8);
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
