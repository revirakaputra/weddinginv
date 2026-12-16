// Adegan 3D "Wayang Kulit": gunungan di depan kelir terbelah, kelir tersingkap, lalu kamera masuk ke
// halaman keraton dengan pendopo joglo dan sepasang wayang pengantin. Semua bentuk dibuat dari kode.
import * as THREE from "three";
import gsap from "gsap";
import type { StageScene } from "../taman-kertas/PaperStage";
import { box, canvasTexture, merge, random, tint } from "../taman-kertas/kit";
import { foreArm, gununganHalf, putri, satria, upperArm } from "./puppets";

const START_Z = 10;
const END_Z = -7;
const GROUND = -2.2;
const SCREEN_W = 11;

/** Balok yang sisi atasnya mengecil: bentuk dasar atap joglo. */
function frustum(w0: number, d0: number, w1: number, d1: number, h: number, y: number) {
  const g = new THREE.BoxGeometry(1, h, 1).toNonIndexed();
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const top = p.getY(i) > 0;
    uv.setXY(i, (uv.getX(i) - 0.5) * (top ? w1 : w0) * 1.6, uv.getY(i) * Math.hypot(h, (d0 - d1) / 2) * 1.6);
    p.setXYZ(i, p.getX(i) * (top ? w1 : w0), p.getY(i) + h / 2 + y, p.getZ(i) * (top ? d1 : d0));
  }
  g.computeVertexNormals();
  return g;
}

/** Setengah kelir; tepi kiri gambar adalah tengah layar. */
const clothTexture = () => canvasTexture(1024, 768, (ctx) => {
  const g = ctx.createRadialGradient(0, 430, 20, 0, 430, 620);
  [[0, "#fff3cf"], [0.28, "#fbd68e"], [0.55, "#d98a45"], [0.8, "#7d3a22"], [1, "#3d1813"]].forEach(([at, c]) => g.addColorStop(at as number, c as string));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 768);
  ctx.fillStyle = "#5a1a0f0d";
  for (let x = 0; x < 1024; x += 3) ctx.fillRect(x, 0, 1, 768);
  for (let y = 0; y < 768; y += 3) ctx.fillRect(0, y, 1024, 1);
  // Pelisir merah dengan motif tumpal emas
  for (const [y, h, dir] of [[0, 214, 1], [676, 92, -1]]) {
    const red = ctx.createLinearGradient(0, 0, 900, 0);
    red.addColorStop(0, "#7c1d18");
    red.addColorStop(1, "#35100f");
    ctx.fillStyle = red;
    ctx.fillRect(0, y, 1024, h);
    const base = dir > 0 ? y + h : y;
    ctx.fillStyle = "#d59a3c";
    ctx.fillRect(0, base - (dir > 0 ? 5 : 0), 1024, 5);
    for (let x = 0; x < 1024; x += 24) {
      ctx.beginPath();
      ctx.moveTo(x + 2, base - dir * 9);
      ctx.lineTo(x + 12, base - dir * 33);
      ctx.lineTo(x + 22, base - dir * 9);
      ctx.fill();
    }
  }
}, false);
const tileTexture = () => canvasTexture(128, 128, (ctx) => {
  const rnd = random(3);
  ctx.fillStyle = "#4a2018";
  ctx.fillRect(0, 0, 128, 128);
  for (let row = 0; row < 8; row++) for (let col = -1; col < 8; col++) {
    ctx.fillStyle = `hsl(${12 + rnd() * 8} ${44 + rnd() * 10}% ${30 + rnd() * 9}%)`;
    ctx.beginPath();
    ctx.roundRect(col * 16 + (row % 2) * 8 + 0.5, row * 16 - 4, 15, 19, 6);
    ctx.fill();
  }
});
/** Gebyok: panel kayu ukir dengan pintu di tengah. */
const gebyokTexture = () => canvasTexture(1024, 384, (ctx) => {
  ctx.fillStyle = "#6b3018";
  ctx.fillRect(0, 0, 1024, 384);
  ctx.strokeStyle = ctx.fillStyle = "#e7b04c";
  ctx.lineCap = "round";
  for (let i = 0; i < 8; i++) {
    const x = i * 128, door = i === 3 || i === 4;
    ctx.lineWidth = 5;
    ctx.strokeRect(x + 8, 10, 112, 364);
    ctx.fillStyle = door ? "#8d2418" : "#4d2010";
    ctx.fillRect(x + 18, 96, 92, 268);
    ctx.lineWidth = 3;
    ctx.strokeRect(x + 18, 96, 92, 268);
    for (const cy of [52, 160, 298]) for (const s of [-1, 1]) for (const v of [-1, 1]) {
      const r = cy === 52 ? 15 : 22;
      ctx.lineWidth = 4;
      ctx.beginPath();
      for (let a = 0; a < 8; a += 0.25) ctx.lineTo(x + 64 + s * (r + 1 + Math.cos(a) * r * (1 - a / 9)), cy + v * (r * 0.9 + Math.sin(a) * r * (1 - a / 9)));
      ctx.stroke();
    }
  }
}, false);
const floorTexture = () => canvasTexture(128, 128, (ctx) => {
  const rnd = random(8);
  ctx.fillStyle = "#8f5f43";
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) {
    ctx.fillStyle = `hsl(${20 + rnd() * 8} ${34 + rnd() * 8}% ${50 + rnd() * 8}%)`;
    ctx.fillRect(i * 32 + 1, k * 32 + 1, 30, 30);
  }
});
const softTexture = () => canvasTexture(128, 128, (ctx) => {
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  [[0, "ff"], [0.25, "90"], [0.6, "28"], [1, "00"]].forEach(([at, a]) => g.addColorStop(at as number, `#ffffff${a}`));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
}, false);
const skyTexture = () => canvasTexture(16, 512, (ctx) => {
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  [[0, "#1c1230"], [0.4, "#4a1f3c"], [0.66, "#a13f35"], [0.85, "#ea8c45"], [1, "#ffcf83"]].forEach(([at, c]) => g.addColorStop(at as number, c as string));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 16, 512);
}, false);

export function createShadowPlay(canvas: HTMLCanvasElement, reduced: boolean): StageScene {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  const small = Math.min(innerWidth, innerHeight) < 600;
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.75 : 2));
  renderer.shadowMap.enabled = true;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#1a0b0c");
  scene.fog = new THREE.Fog("#b4553a", 17, 85);
  const camera = new THREE.PerspectiveCamera(45, 1, 0.05, 140);
  const rnd = random(31);
  const disposables: { dispose(): void }[] = [renderer];
  const keep = <T extends { dispose(): void }>(d: T) => { disposables.push(d); return d; };
  const dummy = new THREE.Object3D();
  const matte = (options: THREE.MeshStandardMaterialParameters) => keep(new THREE.MeshStandardMaterial({ roughness: 0.9, side: THREE.DoubleSide, ...options }));
  const flat = (options: THREE.MeshBasicMaterialParameters) => keep(new THREE.MeshBasicMaterial({ fog: false, ...options }));
  function add(geometry: THREE.BufferGeometry, material: THREE.Material, parent: THREE.Object3D = scene, x = 0, y = 0, z = 0, cast = true) {
    const mesh = new THREE.Mesh(keep(geometry), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  function instances(geometry: THREE.BufferGeometry, material: THREE.Material, matrices: THREE.Matrix4[]) {
    const mesh = new THREE.InstancedMesh(keep(geometry), material, matrices.length);
    matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.frustumCulled = false;
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(keep(mesh));
  }
  const soft = keep(softTexture());
  const quad = keep(new THREE.PlaneGeometry(1, 1));
  function glow(color: string, opacity: number, size: number, parent: THREE.Object3D, x: number, y: number, z: number, h = size) {
    const mesh = new THREE.Mesh(quad, flat({ map: soft, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }));
    mesh.position.set(x, y, z);
    mesh.scale.set(size, h, 1);
    parent.add(mesh);
    return mesh;
  }
  const gold = matte({ color: "#e2a53a", roughness: 0.45, metalness: 0.3, emissive: "#6b3c08", emissiveIntensity: 0.5 });
  const wood = matte({ color: "#7a3b1f" });
  const dark = matte({ color: "#3b1a12" });

  // --- Panggung wayang: kelir, gunungan, simpingan, blencong ---
  const stage = new THREE.Group();
  scene.add(stage);
  const stageLight = new THREE.HemisphereLight("#ffe6bd", "#8a4a2c", 1.2);
  const lamp = new THREE.SpotLight("#ffdcab", 105, 30, 0.75, 0.6);
  lamp.position.set(0.5, 2.6, 6.5);
  lamp.target.position.set(0, -0.2, 0);
  lamp.castShadow = true;
  lamp.shadow.mapSize.setScalar(small ? 1024 : 2048);
  lamp.shadow.bias = -0.0008;
  scene.add(stageLight, lamp, lamp.target);

  const clothMap = keep(clothTexture());
  const clothMaterial = matte({ map: clothMap, emissiveMap: clothMap, emissive: "#ffffff", emissiveIntensity: 0.5 });
  const cloths = [-1, 1].map((side) => {
    const g = new THREE.PlaneGeometry(1, 7.4, 90, 1);
    const mesh = add(g, clothMaterial, stage, 0, 0.75, -0.32, false);
    mesh.scale.x = side;
    const along = Float32Array.from({ length: g.attributes.position.count }, (_, i) => g.attributes.position.getX(i) + 0.5);
    return { g, along };
  });
  function drape(open: number) {
    for (const { g, along } of cloths) {
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const t = along[i];
        p.setX(i, THREE.MathUtils.lerp(t * SCREEN_W, 2.6 + t * (SCREEN_W - 2.6), open));
        p.setZ(i, -Math.abs(Math.sin(t * 46)) * 0.34 * open);
      }
      p.needsUpdate = true;
      g.computeVertexNormals();
    }
  }
  // Gedebog (batang pisang) tempat wayang ditancapkan
  const trunk = matte({ color: "#8fa35a" });
  const logs = [-1, 1].map((side) => {
    const mesh = add(new THREE.CylinderGeometry(0.17, 0.17, SCREEN_W, 14).rotateZ(Math.PI / 2).translate((side * SCREEN_W) / 2, 0, 0), trunk, stage, 0, -2.06, 0.36);
    return { mesh, side };
  });

  const leather = (make: () => HTMLCanvasElement) => {
    const map = keep(new THREE.CanvasTexture(make()));
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    return matte({ map, emissiveMap: map, emissive: "#ffffff", emissiveIntensity: 0.3, alphaTest: 0.45, roughness: 0.7 });
  };
  const H = 3.95, W = H / 3;
  const gununganMaterial = leather(gununganHalf);
  const gununganPlane = keep(new THREE.PlaneGeometry(W, H).translate(W / 2, 0, 0));
  const halves = [-1, 1].map((side) => {
    const half = new THREE.Group();
    const mesh = new THREE.Mesh(gununganPlane, gununganMaterial);
    mesh.scale.x = side;
    mesh.castShadow = true;
    mesh.position.y = -0.18;
    half.add(mesh);
    stage.add(half);
    return { half, side };
  });

  const px = 1 / 1000; // Satu wayang setinggi ~1 satuan; kaki di y = 0.
  const bodies = { satria: leather(satria), putri: leather(putri) };
  const upperMaterial = leather(upperArm), foreMaterial = leather(foreArm);
  const bodyPlane = keep(new THREE.PlaneGeometry(640 * px, 1024 * px).translate(0, 476 * px, 0));
  const upperPlane = keep(new THREE.PlaneGeometry(80 * px, 280 * px).translate(0, -110 * px, 0));
  const forePlane = keep(new THREE.PlaneGeometry(110 * px, 320 * px).translate(15 * px, -136 * px, 0));
  const rod = keep(new THREE.CylinderGeometry(0.006, 0.01, 0.3, 6).translate(0, -0.1, 0));
  function puppet(kind: "satria" | "putri", flip: boolean, s: number, parent: THREE.Object3D, x: number, y: number, z: number) {
    const root = new THREE.Group();
    root.position.set(x, y, z);
    root.scale.set(flip ? -s : s, s, s);
    parent.add(root);
    const piece = (geometry: THREE.BufferGeometry, material: THREE.Material, to: THREE.Object3D) => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.castShadow = mesh.receiveShadow = true;
      to.add(mesh);
    };
    piece(bodyPlane, bodies[kind], root);
    piece(rod, gold, root);
    const arms = ([[kind === "satria" ? 372 : 362, 0.012], [kind === "satria" ? 240 : 256, -0.012]] as const).map(([sx, dz]) => {
      const shoulder = new THREE.Group(), elbow = new THREE.Group();
      shoulder.position.set((sx - 320) * px, (1000 - 388 + 8) * px, dz);
      elbow.position.set(0, -220 * px, dz / 3);
      piece(upperPlane, upperMaterial, shoulder);
      piece(forePlane, foreMaterial, elbow);
      shoulder.add(elbow);
      root.add(shoulder);
      return { shoulder, elbow };
    });
    return { root, arms };
  }
  type Puppet = ReturnType<typeof puppet>;
  function gesture({ arms: [front, back] }: Puppet, a: number, b: number, c: number, d: number) {
    front.shoulder.rotation.z = a;
    front.elbow.rotation.z = b;
    back.shoulder.rotation.z = c;
    back.elbow.rotation.z = d;
  }
  // Simpingan: barisan wayang di kiri dan kanan kelir, terlihat di layar lebar
  const simpingan = [-1, 1].map((side) => {
    const g = new THREE.Group();
    stage.add(g);
    for (let i = 0; i < 6; i++) gesture(puppet(i % 2 ? "putri" : "satria", side > 0, 2.5 + i * 0.14, g, side * (2.75 + i * 0.82), -1.88, 0.1 + i * 0.05), 0.25, 0.3, -0.2, 0.35);
    return { g, side };
  });

  // Blencong: lampu minyak gantung
  const blencong = new THREE.Group();
  blencong.position.set(0, 2.06, 0.75);
  stage.add(blencong);
  add(merge([
    new THREE.SphereGeometry(0.17, 20, 10, 0, 6.3, Math.PI / 2, Math.PI / 2).scale(1.25, 0.8, 1), new THREE.CylinderGeometry(0.215, 0.215, 0.03, 20).scale(1, 1, 0.8),
    new THREE.ConeGeometry(0.05, 0.16, 10).rotateX(Math.PI).translate(0, -0.2, 0),
    ...[-1, 1].flatMap((s) => [new THREE.SphereGeometry(0.06, 10, 8).scale(1.6, 0.7, 1).translate(s * 0.28, 0.01, 0), new THREE.CylinderGeometry(0.006, 0.006, 3, 5).translate(s * 0.17, 1.5, 0)]),
  ]), gold, blencong, 0, 0, 0, false);
  const flames = [glow("#ffb347", 0.75, 1.5, blencong, 0, 0.12, 0.1), glow("#fff0b8", 1, 0.2, blencong, 0, 0.12, 0.14, 0.36)];

  // --- Halaman keraton ---
  const court = new THREE.Group();
  scene.add(court);
  const courtLight = new THREE.HemisphereLight("#ffd3a1", "#7a4a3c", 0);
  const sun = new THREE.DirectionalLight("#ffc07a", 0);
  sun.position.set(-7, 9, -6);
  sun.target.position.set(0, GROUND, -19);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 9, bottom: -9, near: 1, far: 40 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  const inner = new THREE.PointLight("#ffb457", 0, 14, 1.6);
  inner.position.set(0, GROUND + 1.9, -22);
  const front = new THREE.SpotLight("#ffd69b", 0, 22, 0.6, 0.8, 1.2); // Menerangi sepasang wayang.
  front.position.set(0, 1.5, -8);
  front.target.position.set(0, GROUND + 1, -17);
  scene.add(courtLight, sun, sun.target, inner, front, front.target);

  add(new THREE.PlaneGeometry(190, 70), flat({ map: keep(skyTexture()) }), court, 0, 30, -100, false);
  glow("#ffb25c", 0.85, 46, court, 6, 7, -98);
  add(new THREE.CircleGeometry(4.6, 56), flat({ color: "#ffe3a6" }), court, 6, 10.5, -97, false);
  const stars = new THREE.BufferGeometry();
  stars.setAttribute("position", new THREE.Float32BufferAttribute(Array.from({ length: 160 }, () => [(rnd() - 0.5) * 120, 18 + rnd() * 26, -96]).flat(), 3));
  court.add(new THREE.Points(keep(stars), keep(new THREE.PointsMaterial({ color: "#ffe9c4", size: 2, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.7 }))));
  function ridge(z: number, color: string, height: (x: number) => number) {
    const shape = new THREE.Shape();
    shape.moveTo(-80, -12);
    for (let x = -80; x <= 80; x += 0.5) shape.lineTo(x, GROUND + height(x));
    shape.lineTo(80, -12);
    add(new THREE.ShapeGeometry(shape), flat({ color }), court, 0, 0, z, false);
  }
  const wave = (x: number, s: number) => Math.sin(x * 0.35 + s) + Math.sin(x * 0.9 + s * 2.3) * 0.35;
  ridge(-90, "#8d3f3c", (x) => 2 + 14 * Math.exp(-((Math.abs(x + 9) / 12) ** 1.1)) + 9 * Math.exp(-Math.abs(x - 26) / 11) + wave(x, 1) * 0.3);
  ridge(-72, "#6b2c31", (x) => 3.2 + wave(x * 0.6, 2) * 0.9);
  ridge(-56, "#471f27", (x) => 2.6 + wave(x * 1.6, 5) * 0.5 + Math.abs(wave(x * 4, 3)) * 0.3);

  const floorMap = keep(floorTexture());
  const floorGeometry = new THREE.PlaneGeometry(90, 106).rotateX(-Math.PI / 2);
  const fuv = floorGeometry.attributes.uv;
  for (let i = 0; i < fuv.count; i++) fuv.setXY(i, fuv.getX(i) * 45, fuv.getY(i) * 53);
  add(floorGeometry, matte({ map: floorMap, color: "#cfa07f" }), scene, 0, GROUND - 0.02, -38, false);
  add(box(1.9, 0.03, 31, 0, GROUND, -3.5), matte({ color: "#8e2a20" }), scene, 0, 0, 0, false); // Jalan permadani
  add(merge([-1, 1].map((s) => box(0.07, 0.035, 31, s * 0.86, GROUND + 0.002, -3.5))), gold, scene, 0, 0, 0, false);

  // Pendopo joglo
  const hall = new THREE.Group();
  hall.position.set(0, GROUND, -22.5);
  court.add(hall);
  const stone = matte({ color: "#c9a587" });
  add(merge([box(7.2, 0.2, 6, 0, 0.1, 0), box(6.8, 0.2, 5.6, 0, 0.3, 0), box(2.4, 0.26, 0.4, 0, 0.13, 3.2), box(2.4, 0.13, 0.4, 0, 0.065, 3.55)]), stone, hall);
  const posts: THREE.BufferGeometry[] = [], trims: THREE.BufferGeometry[] = [];
  const column = (x: number, z: number, r: number, h: number) => {
    posts.push(new THREE.CylinderGeometry(r * 0.85, r, h, 10).translate(x, 0.4 + h / 2, z));
    trims.push(box(r * 3, 0.14, r * 3, x, 0.47, z), box(r * 2.8, 0.08, r * 2.8, x, 0.36 + h, z), box(r * 2.4, 0.05, r * 2.4, x, 0.4 + h * 0.5, z));
  };
  for (const x of [-3.05, -1.85, 1.85, 3.05]) for (const z of [-2.5, 2.5]) column(x, z, 0.075, 1.6);
  for (const x of [-1.15, 1.15]) for (const z of [-1, 1]) column(x, z, 0.11, 2.3);
  posts.push(box(6.5, 0.16, 0.14, 0, 1.98, 2.5), box(6.5, 0.16, 0.14, 0, 1.98, -2.5));
  add(merge(posts), wood, hall);
  const tiles = matte({ map: keep(tileTexture()) });
  add(merge([frustum(7.7, 6.3, 4.7, 3.5, 0.62, 2.04), frustum(4.7, 3.5, 2.9, 1.7, 0.62, 2.66), frustum(2.9, 1.7, 1.9, 0.12, 1.15, 3.28)]), tiles, hall);
  trims.push(box(7.74, 0.07, 6.34, 0, 2.04, 0), box(4.76, 0.05, 3.56, 0, 2.67, 0), box(2.94, 0.05, 1.74, 0, 3.29, 0), box(2.06, 0.1, 0.16, 0, 4.45, 0));
  // Ornamen bubungan: mahkota kecil dan ujung melengkung
  for (const s of [-1, 1]) trims.push(new THREE.TorusGeometry(0.16, 0.035, 6, 14, 3.6).rotateZ(s > 0 ? -1.2 : 0.75).translate(s * 1.08, 4.58, 0));
  trims.push(new THREE.ConeGeometry(0.12, 0.42, 8).translate(0, 4.68, 0));
  for (let i = 0; i < 32; i++) trims.push(new THREE.ConeGeometry(0.07, 0.16, 3).rotateX(Math.PI).translate(-3.72 + i * 0.24, 1.96, 3.14)); // Lisplang
  add(merge(trims), gold, hall);
  const gebyok = keep(gebyokTexture());
  add(new THREE.PlaneGeometry(6, 1.62), matte({ map: gebyok, emissiveMap: gebyok, emissive: "#ffb867", emissiveIntensity: 0.45 }), hall, 0, 1.21, -1.9, false);
  // Lampu gantung pendopo
  const robyong = new THREE.Group();
  robyong.position.set(0, 1.95, 1.4);
  hall.add(robyong);
  add(merge([new THREE.CylinderGeometry(0.1, 0.16, 0.2, 10), new THREE.TorusGeometry(0.26, 0.018, 6, 24).rotateX(Math.PI / 2).translate(0, -0.06, 0), new THREE.CylinderGeometry(0.008, 0.008, 0.5, 4).translate(0, 0.3, 0)]), gold, robyong, 0, 0, 0, false);
  const lampGlows = [glow("#ffb04f", 0.8, 1.7, robyong, 0, -0.03, 0.2), glow("#ffc069", 0.5, 7, hall, 0, 1.2, -1.2, 2.6)];

  // Pagar keliling halaman
  const wall: THREE.BufferGeometry[] = [], caps: THREE.BufferGeometry[] = [];
  for (const s of [-1, 1]) {
    wall.push(box(15, 1.3, 0.4, s * 12, GROUND + 0.65, -26));
    caps.push(box(15.2, 0.12, 0.6, s * 12, GROUND + 1.36, -26));
    for (let i = 0; i < 6; i++) {
      wall.push(box(0.5, 1.6, 0.6, s * (5 + i * 2.8), GROUND + 0.8, -26));
      caps.push(frustum(0.7, 0.8, 0.1, 0.1, 0.4, 1.6).translate(s * (5 + i * 2.8), GROUND, -26));
    }
  }
  add(merge(wall), matte({ color: "#e3c3a0" }), court);
  add(merge(caps), tiles, court);

  // Beringin kembar dan semak
  const blob = tint(new THREE.IcosahedronGeometry(1, 2), (_, y) => new THREE.Color("#23402c").lerp(new THREE.Color("#8d8f3f"), Math.max(0, y * 0.5 + 0.35)));
  const bp = blob.attributes.position;
  for (let i = 0; i < bp.count; i++) {
    const n = 1 + Math.sin(bp.getX(i) * 9) * Math.sin(bp.getY(i) * 8 + 1) * Math.sin(bp.getZ(i) * 9) * 0.16;
    bp.setXYZ(i, bp.getX(i) * n, bp.getY(i) * n, bp.getZ(i) * n);
  }
  blob.computeVertexNormals();
  const leaves: THREE.Matrix4[] = [], roots: THREE.BufferGeometry[] = [];
  const clump = (x: number, y: number, z: number, s: number, sy = 0.8) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, rnd() * 6.3, 0);
    dummy.scale.set(s, s * sy, s);
    dummy.updateMatrix();
    leaves.push(dummy.matrix.clone());
  };
  for (const [x, z, s] of [[-6.1, -20, 1], [6.1, -20, 1], [-11.5, -23, 1.1], [11.5, -23, 1.1], [-8, -31, 1.3], [8, -31, 1.3], [-17, -27, 1.4], [17, -27, 1.4]]) {
    for (let i = 0; i < 12; i++) {
      const a = i * 2.4, r = Math.sqrt(i / 12) * 1.65 * s;
      clump(x + Math.cos(a) * r, GROUND + (3.5 - r * 0.42 + rnd() * 0.35) * s, z + Math.sin(a) * r * 0.8, (0.72 + rnd() * 0.25) * s);
    }
    for (let i = 0; i < 9; i++) roots.push(new THREE.CylinderGeometry(0.05 * s, 0.1 * s, 3 * s, 6).translate(x + Math.cos(i * 0.7) * 0.22 * (i % 3) * s, GROUND + 1.5 * s, z + Math.sin(i * 0.7) * 0.2 * (i % 3) * s));
  }
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) clump(s * (4.1 + i * 0.62), GROUND + 0.14, -19.2 - (i % 3) * 0.35, 0.36 + rnd() * 0.14);
  instances(blob, matte({ vertexColors: true, flatShading: true }), leaves);
  add(merge(roots), dark, court);

  // Obor (oncor) di tepi jalan
  const poles: THREE.BufferGeometry[] = [];
  const torches = [-9.6, -12, -14.4].flatMap((z, i) => [-1, 1].map((s) => {
    const x = s * (1.22 + i * 0.02);
    poles.push(new THREE.CylinderGeometry(0.022, 0.028, 1.15, 7).translate(x, GROUND + 0.57, z), new THREE.CylinderGeometry(0.065, 0.035, 0.16, 8).translate(x, GROUND + 1.2, z));
    return [glow("#ff9a3c", 0.6, 1, court, x, GROUND + 1.42, z), glow("#fff0b0", 1, 0.15, court, x, GROUND + 1.4, z + 0.01, 0.34)];
  }));
  add(merge(poles), wood, court);

  // Gong di kiri dan kanan pendopo
  const bronze = matte({ color: "#c98a32", roughness: 0.4, metalness: 0.35, emissive: "#5a2f08", emissiveIntensity: 0.5 });
  for (const s of [-1, 1]) {
    const g = new THREE.Group();
    g.position.set(s * 3, GROUND, -17.4);
    g.rotation.y = -s * 0.35;
    court.add(g);
    add(merge([box(0.09, 1.35, 0.09, -0.62, 0.67, 0), box(0.09, 1.35, 0.09, 0.62, 0.67, 0), box(1.5, 0.11, 0.11, 0, 1.36, 0), box(0.16, 0.1, 0.6, -0.62, 0.05, 0), box(0.16, 0.1, 0.6, 0.62, 0.05, 0)]), matte({ color: "#8e2a20" }), g);
    add(merge([new THREE.CylinderGeometry(0.45, 0.4, 0.13, 32).rotateX(Math.PI / 2).translate(0, 0.74, 0), new THREE.SphereGeometry(0.12, 16, 10).translate(0, 0.74, 0.07), new THREE.ConeGeometry(0.1, 0.3, 8).translate(0, 1.55, 0)]), bronze, g);
  }

  // Sepasang pengantin wayang
  const bride = puppet("putri", true, 2.05, court, 0.98, GROUND + 0.12, -16.4);
  const groom = puppet("satria", false, 2.1, court, -0.98, GROUND + 0.12, -16.4);

  // Kelopak melati yang turun perlahan
  const petals = Array.from({ length: small ? 24 : 44 }, () => ({ x: (rnd() - 0.5) * 9, y: rnd() * 6, z: -10.5 - rnd() * 8, v: 0.16 + rnd() * 0.2, a: rnd() * 6.3 }));
  const drift = new THREE.InstancedMesh(keep(new THREE.CircleGeometry(0.045, 7).scale(1, 0.6, 1)), matte({ color: "#fff5de", emissive: "#ffdca0", emissiveIntensity: 0.5 }), petals.length);
  drift.frustumCulled = false;
  scene.add(keep(drift));

  const state = { part: 0, travel: 0, scroll: 0 };
  let closedZ = START_Z;
  let draped = -1;
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };

  function pose(time: number) {
    const z = THREE.MathUtils.lerp(closedZ, END_Z, state.travel) - state.scroll * 3;
    const t = reduced ? 0 : time;
    stage.visible = z > -1;
    if (stage.visible && draped !== state.part) { drape(state.part); draped = state.part; }
    const breathe = Math.sin(t * 1.1) * 0.012 * (1 - state.part);
    for (const { half, side } of halves) {
      half.position.set(side * state.part * 2.05, Math.sin(state.part * Math.PI) * 0.12, 0.1 + state.part * 0.35);
      half.rotation.set(0, -side * state.part * 0.6, -side * state.part * 0.16 + breathe);
    }
    for (const { mesh, side } of logs) mesh.position.x = side * state.part * 2.4;
    for (const { g, side } of simpingan) g.position.x = side * state.part * 1.7;
    const flicker = 1 + (Math.sin(t * 11) + Math.sin(t * 17.3 + 1) + Math.sin(t * 5.1)) * 0.025;
    flames[0].scale.setScalar(1.5 * flicker);
    flames[1].scale.y = 0.36 * flicker;
    // Cahaya berpindah dari panggung ke halaman keraton.
    const inside = THREE.MathUtils.smoothstep(state.part, 0.1, 0.8);
    const out = stage.visible ? 1 : 0;
    stageLight.intensity = 1.2 * (1 - inside);
    lamp.intensity = 105 * flicker * out * (1 - 0.4 * inside);
    courtLight.intensity = 1.9 * inside;
    sun.intensity = 2.1 * inside;
    inner.intensity = 26 * flicker * inside;
    front.intensity = 42 * inside;
    court.visible = state.part > 0;
    drift.visible = court.visible;
    lampGlows[0].scale.setScalar(1.7 * flicker);
    torches.forEach(([halo, flame], i) => {
      const f = 1 + Math.sin(t * 9 + i * 2) * 0.1 + Math.sin(t * 15 + i) * 0.06;
      halo.scale.setScalar(f);
      flame.scale.y = 0.34 * f;
    });
    // Gerak wayang: sembah dan ayunan lembut
    const bow = Math.sin(t * 0.9);
    gesture(groom, 0.75 + bow * 0.1, 1.15 + Math.sin(t * 0.9 + 0.6) * 0.16, -0.35 - bow * 0.06, 0.55);
    gesture(bride, 0.6 + Math.sin(t * 0.9 + 1.2) * 0.09, 1.35 + Math.sin(t * 0.9 + 2) * 0.15, -0.28, 0.6 + bow * 0.08);
    groom.root.rotation.z = -0.02 + bow * 0.012;
    bride.root.rotation.z = 0.02 - Math.sin(t * 0.9 + 0.8) * 0.012;
    petals.forEach((f, i) => {
      dummy.position.set(f.x + Math.sin(t * 0.5 + f.a) * 0.5, 3.6 - ((f.y + t * f.v) % 6), f.z);
      dummy.rotation.set(t * 0.7 + f.a, f.a + t * 0.5, f.a);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      drift.setMatrixAt(i, dummy.matrix);
    });
    drift.instanceMatrix.needsUpdate = true;

    pointer.sx += (pointer.x - pointer.sx) * 0.04;
    pointer.sy += (pointer.y - pointer.sy) * 0.04;
    const sway = 0.15 + 0.85 * Math.abs(state.travel * 2 - 1);
    camera.position.set(pointer.sx * 0.35 * sway, pointer.sy * 0.16 * sway + state.scroll * 0.9, z);
    camera.lookAt(0, 0.1 * state.travel + state.scroll * 0.6, z - 10);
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
    closedZ = Math.max(START_Z, 0.6 + 1.5 / (Math.tan(Math.PI / 8) * camera.aspect)); // Gunungan utuh di layar sempit.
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
  // Siapkan halaman keraton lebih dulu supaya pembukaan tidak tersendat.
  state.part = 0.5;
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
        .to(state, { part: 1, duration: 2.5, ease: "power2.inOut" }, 0)
        .to(state, { travel: 1, duration: 4.2, ease: "power2.inOut" }, 0.8)
        .call(done, undefined, 4.5);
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
