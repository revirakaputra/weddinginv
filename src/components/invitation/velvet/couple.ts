// Sepasang pengantin yang berdansa waltz. Satuan meter, kaki di y = 0; tangan dan kaki mengikuti titik tujuan (IK dua ruas).
import * as THREE from "three";
import { merge } from "../taman-kertas/kit";

type V3 = readonly [number, number, number];
type Keep = <T extends { dispose(): void }>(d: T) => T;
const UP = new THREE.Vector3(0, 1, 0);
const v = (p: V3) => new THREE.Vector3(...p);

function lathe(points: [number, number][], flat = 1, segments = 40) {
  const curve = new THREE.SplineCurve(points.map(([r, y]) => new THREE.Vector2(r, y)));
  return new THREE.LatheGeometry(curve.getPoints(points.length * 5).map((p) => p.setX(Math.max(0, p.x))), segments).scale(1, 1, flat);
}
/** Ruas lengan atau kaki sepanjang 1 satuan dengan ujung membulat. */
const segment = (a: number, b: number, length: number) =>
  lathe([[0, -a], [a * 0.8, -a * 0.55], [a, 0.04], [(a + b) / 2 + 0.003, length * 0.4], [b, length - 0.03], [b * 0.8, length + b * 0.5], [0, length + b]], 1, 16);

/** Badan dari penampang lonjong: baris [tinggi, setengah lebar, setengah tebal], dari bawah ke atas. */
function body(rows: V3[], square = 0.88, around = 48) {
  const curve = new THREE.CatmullRomCurve3(rows.map(([y, w, d]) => new THREE.Vector3(w, y, d)));
  const steps = rows.length * 5;
  const g = new THREE.CylinderGeometry(1, 1, 1, around, steps, true), p = g.attributes.position;
  const rings = curve.getPoints(steps);
  const bend = (x: number) => Math.sign(x) * Math.abs(x) ** square;
  for (let r = 0, i = 0; r <= steps; r++) for (let k = 0; k <= around; k++, i++) {
    const a = (k / around) * Math.PI * 2 + Math.PI, ring = rings[steps - r];
    p.setXYZ(i, bend(Math.sin(a)) * ring.x, ring.y, bend(Math.cos(a)) * ring.z);
  }
  g.computeVertexNormals();
  seam(g, around, steps);
  /** Kedalaman permukaan depan di titik (x, y), untuk menempelkan kemeja dan kerah. */
  const front = (x: number, y: number) => {
    let k = 1;
    while (k < rings.length - 1 && rings[k].y < y) k++;
    const a = rings[k - 1], b = rings[k], t = THREE.MathUtils.clamp((y - a.y) / (b.y - a.y), 0, 1);
    const u = Math.min(1, Math.abs(x) / (a.x + (b.x - a.x) * t));
    return (a.z + (b.z - a.z) * t) * Math.max(0, 1 - u ** (2 / square)) ** (square / 2);
  };
  return { geometry: g, front };
}
/** Samakan normal kolom pertama dan terakhir supaya sambungan tidak terlihat. */
function seam(g: THREE.BufferGeometry, around: number, rings: number) {
  const n = g.attributes.normal;
  for (let r = 0; r <= rings; r++) {
    const a = r * (around + 1), b = a + around;
    const x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1;
    n.setXYZ(a, x / l, y / l, z / l);
    n.setXYZ(b, x / l, y / l, z / l);
  }
}
const bump = (x: number, y: number, x0: number, y0: number, w: number, h: number) => Math.exp(-(((x - x0) / w) ** 2) - ((y - y0) / h) ** 2);
const tube = (points: V3[], r: number, steps = 14) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(v)), steps, r, 6);

const GOWN_RINGS = 34, GOWN_SEGMENTS = 132, GOWN_TOP = 1.03;
const SKIN = "#d3a07c";

export function createCouple(keep: Keep, small: boolean) {
  const group = new THREE.Group();
  const cloth = (color: string, o: THREE.MeshPhysicalMaterialParameters = {}) => keep(new THREE.MeshPhysicalMaterial({ color, roughness: 0.75, side: THREE.DoubleSide, ...o }));
  const suit = cloth("#0d0a11", { sheen: 0.35, sheenColor: new THREE.Color("#5a4c66"), sheenRoughness: 0.5 });
  const satin = cloth("#2b2430", { roughness: 0.28, clearcoat: 0.4 });
  const shirt = cloth("#fffaf2");
  const shoe = cloth("#0c090d", { roughness: 0.18, clearcoat: 1 });
  const skin = cloth(SKIN, { roughness: 0.55, sheen: 0.5, sheenColor: new THREE.Color("#ff9a78"), sheenRoughness: 0.5 });
  const hair = cloth("#1d110d", { roughness: 0.42, sheen: 0.5, sheenColor: new THREE.Color("#7a4c30") });
  const ivory = cloth("#fff3e6", { roughness: 0.5, sheen: 1, sheenColor: new THREE.Color("#ffe2c4"), sheenRoughness: 0.35 });
  const gold = cloth("#e7b55a", { metalness: 1, roughness: 0.25 });
  function add(geometry: THREE.BufferGeometry, material: THREE.Material, parent: THREE.Object3D, at: V3 = [0, 0, 0]) {
    const mesh = new THREE.Mesh(keep(geometry), material);
    mesh.position.set(...at);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function limb(a: number, b: number, c: number, l1: number, l2: number, material: THREE.Material) {
    const upper = add(segment(a, b, l1), material, group), lower = add(segment(b, c, l2), material, group);
    const d = new THREE.Vector3(), p = new THREE.Vector3(), joint = new THREE.Vector3();
    return {
      /** Arahkan ruas dari pangkal ke tujuan; siku atau lutut menekuk ke arah `pole`. Mengembalikan posisi ujung. */
      aim(root: THREE.Vector3, target: THREE.Vector3, pole: V3) {
        d.subVectors(target, root);
        const length = Math.min(d.length(), (l1 + l2) * 0.995);
        d.normalize();
        const along = (l1 * l1 - l2 * l2 + length * length) / (2 * length);
        const out = Math.sqrt(Math.max(0, l1 * l1 - along * along));
        p.set(...pole).addScaledVector(d, -p.dot(d)).normalize();
        joint.copy(root).addScaledVector(d, along).addScaledVector(p, out);
        const tip = root.clone().addScaledVector(d, length);
        upper.position.copy(root);
        upper.quaternion.setFromUnitVectors(UP, p.subVectors(joint, root).normalize());
        lower.position.copy(joint);
        lower.quaternion.setFromUnitVectors(UP, p.subVectors(tip, joint).normalize());
        return tip;
      },
      lower,
    };
  }
  /** Tangan: pergelangan di titik asal, jari ke +y, telapak menghadap +z. `side` 1 = kanan. */
  const hand = (side: number, curl: number, size: number) => add(merge([
    new THREE.SphereGeometry(1, 16, 12).scale(0.032, 0.048, 0.0145).translate(0, 0.042, 0),
    new THREE.SphereGeometry(1, 10, 8).scale(0.019, 0.03, 0.016).translate(0, 0.004, 0),
    ...[0, 1, 2, 3].flatMap((i) => {
      const length = [0.066, 0.074, 0.069, 0.054][i], spread = (1.5 - i) * 0.05, x = side * (1.5 - i) * 0.0145;
      const points: V3[] = [[x, 0.066, 0]];
      let angle = curl * 0.25, y = 0.078, z = 0;
      for (const part of [0.46, 0.3, 0.24]) {
        y += Math.cos(angle) * length * part;
        z += Math.sin(angle) * length * part;
        points.push([x + side * (y - 0.078) * spread * 2, y, z]);
        angle += curl * (0.75 + i * 0.08);
      }
      return [tube(points, 0.0078, 10), new THREE.SphereGeometry(0.0078, 8, 6).translate(...points[3])];
    }),
    tube([[side * 0.018, 0.018, 0.004], [side * 0.036, 0.042, 0.012], [side * 0.042, 0.066, 0.019], [side * 0.039, 0.084, 0.024]], 0.0092, 8),
    new THREE.SphereGeometry(0.0092, 8, 6).translate(side * 0.039, 0.084, 0.024),
  ]).scale(size, size, size), skin, group);

  /** Wajah dilukis pada tekstur bola: bibir, mata terpejam, alis, dan rona pipi. Koordinat = arah satuan dari depan. */
  function complexion(bridal: boolean) {
    const c = document.createElement("canvas"), W = c.width = small ? 1024 : 2048, H = c.height = W / 2;
    const g = c.getContext("2d")!;
    g.fillStyle = SKIN;
    g.fillRect(0, 0, W, H);
    const at = (x: number, y: number) => [W * (0.25 + Math.asin(THREE.MathUtils.clamp(x / Math.sqrt(1 - y * y), -1, 1)) / (Math.PI * 2)), H * Math.acos(y) / Math.PI] as const;
    const u = W / 2048;
    const glow = (x: number, y: number, r: number, color: string) => {
      const [X, Y] = at(x, y), f = g.createRadialGradient(X, Y, 0, X, Y, r * u);
      f.addColorStop(0, color);
      f.addColorStop(1, "rgba(200,90,70,0)");
      g.fillStyle = f;
      g.fillRect(X - r * u, Y - r * u, r * u * 2, r * u * 2);
    };
    const line = (points: [number, number][], width: number, color: string) => {
      g.strokeStyle = color;
      g.lineWidth = width * u;
      g.beginPath();
      const q = points.map(([x, y]) => at(x, y));
      g.moveTo(...q[0]);
      g.quadraticCurveTo(...q[1], ...q[2]);
      g.stroke();
    };
    g.lineCap = g.lineJoin = "round";
    for (const s of [-1, 1]) {
      glow(s * 0.5, -0.2, 105, bridal ? "rgba(214,92,80,.34)" : "rgba(190,90,66,.2)");
      glow(s * 0.36, 0.16, 70, bridal ? "rgba(150,80,60,.42)" : "rgba(130,74,54,.3)");
      // Kelopak mata dan bulu mata
      line([[s * 0.24, 0.085], [s * 0.37, 0.0], [s * 0.52, 0.1]], bridal ? 17 : 14, "#1d100c");
      if (bridal) for (let k = 0; k < 6; k++) {
        const x = 0.3 + k * 0.042;
        line([[s * x, 0.045], [s * (x + 0.012), 0.015], [s * (x + 0.03), 0.0]], 6, "#1d100c");
      }
      line([[s * 0.25, 0.16], [s * 0.38, 0.21], [s * 0.53, 0.14]], 5, "rgba(96,52,38,.5)");
      // Alis
      for (let k = 0; k < 3; k++) line([[s * 0.2, 0.275 + k * 0.012], [s * 0.36, 0.37 + k * 0.01], [s * 0.6, 0.26]], bridal ? 9 : 15, "rgba(40,22,16,.8)");
      glow(s * 0.07, -0.21, 16, "rgba(96,44,32,.6)"); // lubang hidung
    }
    // Bibir
    const [, top] = at(0, -0.4), [X, middle] = at(0, -0.45), [, low] = at(0, -0.55), wide = (bridal ? 74 : 80) * u;
    g.fillStyle = bridal ? "#b23a3c" : "#b06a56";
    g.beginPath();
    g.moveTo(X - wide, middle - 5 * u);
    g.quadraticCurveTo(X - wide * 0.4, top - 6 * u, X, top + 4 * u);
    g.quadraticCurveTo(X + wide * 0.4, top - 6 * u, X + wide, middle - 5 * u);
    g.quadraticCurveTo(X, low + 14 * u, X - wide, middle - 5 * u);
    g.fill();
    g.strokeStyle = bridal ? "#74201f" : "#74402f";
    g.lineWidth = 4 * u;
    g.beginPath();
    g.moveTo(X - wide * 1.06, middle - 8 * u);
    g.quadraticCurveTo(X, middle + 9 * u, X + wide * 1.06, middle - 8 * u);
    g.stroke();
    const map = keep(new THREE.CanvasTexture(c));
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    return cloth("#ffffff", { map, roughness: 0.55, sheen: 0.5, sheenColor: new THREE.Color("#ff9a78"), sheenRoughness: 0.5 });
  }

  /** Kepala menghadap +z, pusat di titik asal: tengkorak dipahat menjadi dahi, hidung, pipi, bibir, dan dagu. */
  function face(parent: THREE.Object3D, slim: number, bridal: boolean) {
    const skull = new THREE.SphereGeometry(1, 72, 60);
    const p = skull.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), s = Math.abs(x);
      const jaw = y < 0 ? 1 - (bridal ? 0.4 : 0.31) * Math.abs(y) ** 2.1 : 1 - 0.05 * y * y;
      let out = 0;
      if (z > 0) {
        const slope = THREE.MathUtils.clamp((0.22 - y) / 0.38, 0, 1);
        if (y > -0.3) out += (0.004 + 0.018 * slope ** 1.4) * Math.exp(-((x / (0.07 + 0.06 * slope)) ** 2)) * (1 - THREE.MathUtils.smoothstep(-y, 0.15, 0.27)) * THREE.MathUtils.smoothstep(0.34 - y, 0, 0.2);
        out += 0.005 * bump(s, y, 0.11, -0.17, 0.06, 0.07);
        out -= 0.007 * bump(s, y, 0.3, 0.17, 0.17, 0.1);
        out += 0.0045 * bump(s, y, 0.38, 0.07, 0.14, 0.09);
        out += 0.004 * bump(s, y, 0.3, 0.33, 0.3, 0.09);
        out += 0.004 * bump(s, y, 0.52, -0.12, 0.2, 0.16);
        out += 0.0065 * bump(x, y, 0, -0.41, 0.2, 0.055) + 0.0065 * bump(x, y, 0, -0.53, 0.16, 0.055);
        out += 0.008 * bump(x, y, 0, -0.82, 0.3, 0.14);
      }
      p.setXYZ(i, x * 0.08 * jaw * slim, y * 0.118, z * 0.098 * (y < -0.2 && z < 0 ? 1 + 0.35 * (y + 0.2) : 1) + out);
    }
    skull.computeVertexNormals();
    seam(skull, 72, 60);
    add(skull, complexion(bridal), parent);
    add(merge([-1, 1].flatMap((s) => [
      new THREE.SphereGeometry(0.021, 14, 10).scale(0.38, 1.1, 0.7).rotateY(s * 0.35).translate(s * 0.081 * slim, -0.004, -0.004),
      new THREE.TorusGeometry(0.0165, 0.0035, 6, 16).scale(0.75, 1.15, 1).rotateY(s * 1.25).translate(s * 0.087 * slim, -0.002, -0.004),
    ])), skin, parent);
  }

  /** Rambut: selubung kepala dengan garis rambut dan alur sisiran. `style` mengembalikan [tinggi garis rambut, tebal, alur]. */
  function hairdo(parent: THREE.Object3D, slim: number, style: (x: number, y: number, z: number) => [number, number, number], extra: THREE.BufferGeometry[]) {
    const g = new THREE.SphereGeometry(1, small ? 120 : 180, small ? 60 : 90), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), [line, thick, groove] = style(x, y, z);
      const on = THREE.MathUtils.smoothstep(y, line - 0.05, line + 0.07);
      const r = 0.86 + on * (0.15 + thick + (Math.sin(groove) * 0.5 + Math.sin(groove * 2.3 + 1) * 0.3) * 0.017);
      p.setXYZ(i, x * 0.08 * slim * r, y * 0.118 * r, z * 0.098 * r);
    }
    g.computeVertexNormals();
    seam(g, small ? 120 : 180, small ? 60 : 90);
    add(merge([g, ...extra]), hair, parent);
  }

  // --- Pengantin pria, menghadap +z ---
  const groom = new THREE.Group();
  group.add(groom);
  const torso = body([[0.79, 0.148, 0.112], [0.88, 0.16, 0.12], [0.98, 0.15, 0.108], [1.07, 0.146, 0.104], [1.2, 0.163, 0.116], [1.31, 0.18, 0.122], [1.39, 0.186, 0.108], [1.44, 0.168, 0.088], [1.475, 0.112, 0.07], [1.5, 0.064, 0.056]]);
  add(torso.geometry, suit, groom);
  /** Lembaran yang menempel di dada, dibatasi garis kiri dan kanan. */
  const panel = (y0: number, y1: number, left: (t: number) => number, right: (t: number) => number, lift: number) => {
    const g = new THREE.PlaneGeometry(1, 1, 10, 20), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const t = p.getY(i) + 0.5, u = p.getX(i) + 0.5, y = y0 + (y1 - y0) * t, x = left(t) * (1 - u) + right(t) * u;
      p.setXYZ(i, x, y, torso.front(x, y) + lift);
    }
    g.computeVertexNormals();
    return g;
  };
  add(panel(1.1, 1.49, (t) => -0.052 * t, (t) => 0.052 * t, 0.003), shirt, groom);
  add(panel(1.02, 1.17, (t) => -0.005 - 0.034 * Math.sin(t * Math.PI), (t) => 0.005 + 0.034 * Math.sin(t * Math.PI), 0.0022), ivory, groom);
  add(merge([-1, 1].map((s) => {
    const inner = (t: number) => s * (0.002 + 0.05 * t), outer = (t: number) => s * (0.004 + 0.05 * t + 0.052 * Math.sin(Math.min(1, t * 1.12) * Math.PI * 0.62) * (t > 0.86 ? 1 - (t - 0.86) * 4.5 : 1));
    return s > 0 ? panel(1.1, 1.488, inner, outer, 0.008) : panel(1.1, 1.488, outer, inner, 0.008);
  })), satin, groom);
  add(merge([0, 1, 2].map((i) => new THREE.SphereGeometry(0.0055, 10, 8).translate(0, 1.24 + i * 0.07, torso.front(0, 1.24 + i * 0.07) + 0.005))), gold, groom);
  // Dasi kupu-kupu
  add(merge([...[-1, 1].map((s) => new THREE.SphereGeometry(1, 16, 10).scale(0.026, 0.017, 0.009).rotateZ(s * 0.12).translate(s * 0.026, 1.49, 0.068)), new THREE.SphereGeometry(0.009, 10, 8).translate(0, 1.49, 0.072)]), satin, groom);
  // Mawar kecil di dada
  add(merge([0, 1, 2, 3, 4].map((i) => new THREE.SphereGeometry(0.011, 10, 8).scale(1, 1, 0.7).translate(0.118 + Math.cos(i * 1.257) * 0.009, 1.335 + Math.sin(i * 1.257) * 0.009, torso.front(0.118, 1.335) + 0.012))), ivory, groom);
  add(body([[1.46, 0.056, 0.056], [1.53, 0.051, 0.054], [1.62, 0.052, 0.056]], 1).geometry.translate(0, 0, 0.002), skin, groom);
  add(body([[1.475, 0.062, 0.062], [1.5, 0.058, 0.06], [1.53, 0.055, 0.058]], 1).geometry.translate(0, 0, 0.003), shirt, groom);
  // Ekor jas: pendek di depan, memanjang ke belakang, terbelah di tengah
  add(merge([-1, 1].map((s) => {
    const g = new THREE.PlaneGeometry(1, 1, 24, 20), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) + 0.5, t = 0.5 - p.getY(i), a = Math.PI - s * (0.02 + u * 2.3);
      const drop = 0.05 + 0.47 * (1 - THREE.MathUtils.smoothstep(u, 0.3, 0.95)), r = 1.05 + t * 0.16 * (1 - u * 0.6);
      p.setXYZ(i, Math.sin(a) * 0.158 * r, 1.03 - t * drop, Math.cos(a) * 0.118 * r - t * 0.02 * (1 - u));
    }
    g.computeVertexNormals();
    return g;
  })), suit, groom);
  const groomHead = new THREE.Group();
  groomHead.position.set(0, 1.662, 0.016);
  groom.add(groomHead);
  face(groomHead, 1.04, false);
  hairdo(groomHead, 1.04, (x, y, z) => {
    const side = Math.abs(x), front = THREE.MathUtils.smoothstep(z, -0.1, 0.75);
    const line = THREE.MathUtils.lerp(z < -0.2 ? -0.5 : -0.12, 0.56 + side * 0.1, front);
    const top = THREE.MathUtils.smoothstep(y, 0.3, 0.8);
    return [line, 0.02 + top * 0.07 + 0.13 * bump(x, z, 0.1, 0.5, 0.5, 0.34) * top - 0.05 * bump(x, 0, -0.42, 0, 0.05, 1) * top, top > 0.2 ? (x * 1.1 + z * 0.35) * 44 : y * 30 + z * 22];
  }, []);

  // --- Pengantin wanita: kelompoknya diputar supaya menghadap pria ---
  const bride = new THREE.Group();
  group.add(bride);
  const bodice = body([[0.97, 0.114, 0.094], [1.03, 0.103, 0.082], [1.12, 0.114, 0.09], [1.2, 0.128, 0.1], [1.26, 0.135, 0.104], [1.315, 0.137, 0.096]], 0.95).geometry;
  const bp = bodice.attributes.position;
  for (let i = 0; i < bp.count; i++) {
    const x = bp.getX(i), y = bp.getY(i);
    if (bp.getZ(i) <= 0) continue;
    const up = THREE.MathUtils.smoothstep(y, 1.2, 1.315);
    bp.setXYZ(i, x, y + up * (0.016 * bump(Math.abs(x), 0, 0.06, 0, 0.04, 1) - 0.012 * bump(x, 0, 0, 0, 0.025, 1)), bp.getZ(i) + 0.02 * bump(Math.abs(x), y, 0.055, 1.245, 0.045, 0.05));
  }
  bodice.computeVertexNormals();
  add(bodice, ivory, bride);
  add(body([[1.25, 0.126, 0.09], [1.32, 0.134, 0.084], [1.365, 0.13, 0.07], [1.395, 0.098, 0.056], [1.42, 0.052, 0.046], [1.46, 0.038, 0.041], [1.57, 0.038, 0.042]], 0.95).geometry, skin, bride);
  add(new THREE.TorusGeometry(0.105, 0.006, 8, 48).rotateX(Math.PI / 2).scale(1, 2, 0.8), gold, bride, [0, 1.035, 0]);
  // Kalung mutiara
  add(merge(Array.from({ length: 17 }, (_, i) => {
    const a = (i / 16 - 0.5) * 2.7, drop = Math.cos(a) ** 2;
    return new THREE.SphereGeometry(0.0048, 8, 6).translate(Math.sin(a) * 0.066, 1.425 - drop * 0.048, 0.02 + Math.cos(a) * 0.052 + drop * 0.006);
  })), ivory, bride);
  const brideHead = new THREE.Group();
  brideHead.position.set(0, 1.592, 0.014);
  bride.add(brideHead);
  face(brideHead, 0.96, true);
  // Belah tengah, disisir ke sanggul rendah; beberapa helai ikal dibiarkan jatuh di pelipis
  hairdo(brideHead, 0.96, (x, y, z) => {
    const side = Math.abs(x), front = THREE.MathUtils.smoothstep(z, -0.05, 0.8);
    return [THREE.MathUtils.lerp(-0.42, 0.6 - side * 0.35, front), 0.04 + 0.04 * THREE.MathUtils.smoothstep(side, 0.02, 0.2) - 0.02 * front, Math.atan2(side + 0.04, y + 0.2) * 30 + z * 2];
  }, [
    new THREE.TorusKnotGeometry(0.031, 0.0175, small ? 90 : 140, 10, 3, 4).scale(1.1, 1, 0.75).translate(0, -0.012, -0.122),
    new THREE.SphereGeometry(0.04, 18, 14).translate(0, -0.012, -0.112),
    ...[-1, 1].flatMap((s) => [
      tube([[s * 0.056, 0.052, 0.07], [s * 0.074, 0.02, 0.06], [s * 0.076, -0.02, 0.054], [s * 0.068, -0.05, 0.058], [s * 0.074, -0.078, 0.052], [s * 0.066, -0.1, 0.056]], 0.0026, 26),
      tube([[s * 0.06, 0.05, 0.062], [s * 0.078, 0.01, 0.05], [s * 0.074, -0.03, 0.048], [s * 0.08, -0.06, 0.046], [s * 0.073, -0.085, 0.048]], 0.0022, 22),
    ]),
  ]);
  // Tiara: bando tipis dengan lengkung halus dan mutiara
  const crown = (a: number, h: number): V3 => [Math.sin(a) * 0.082, 0.088 + Math.cos(a) * 0.016 + h, Math.cos(a) * 0.062 + 0.006];
  add(merge([
    tube(Array.from({ length: 13 }, (_, i) => crown((i / 12 - 0.5) * 2.6, 0)), 0.0026, 40),
    ...Array.from({ length: 9 }, (_, i) => {
      const a = (i / 8 - 0.5) * 2.1, h = 0.012 + 0.02 * Math.cos(a) ** 2, w = 0.13;
      return tube([crown(a - w, 0), crown(a - w * 0.6, h * 0.7), crown(a, h), crown(a + w * 0.6, h * 0.7), crown(a + w, 0)], 0.0017, 14);
    }),
  ]), gold, brideHead);
  add(merge(Array.from({ length: 9 }, (_, i) => {
    const a = (i / 8 - 0.5) * 2.1;
    return new THREE.SphereGeometry(0.0042, 8, 6).translate(...crown(a, 0.016 + 0.02 * Math.cos(a) ** 2));
  })), ivory, brideHead);
  add(merge([-1, 1].map((s) => new THREE.SphereGeometry(0.0085, 10, 8).translate(s * 0.081, -0.036, 0.004))), ivory, brideHead);

  // Gaun: cincin lipatan yang mengembang dan terpuntir mengikuti putaran
  const rings = small ? 26 : GOWN_RINGS, around = small ? 100 : GOWN_SEGMENTS;
  const gown = keep(new THREE.CylinderGeometry(1, 1, 1, around, rings, true));
  const lace = document.createElement("canvas");
  lace.width = 1024;
  lace.height = 512;
  const ctx = lace.getContext("2d")!;
  ctx.fillStyle = "#fff6ec";
  ctx.fillRect(0, 0, 1024, 512);
  ctx.strokeStyle = ctx.fillStyle = "#e3c39b";
  for (let i = 0; i < 16; i++) for (const [y, s] of [[462, 1], [380, 0.6], [318, 0.36]]) {
    ctx.save();
    ctx.translate(i * 64 + (s < 1 ? 32 : 0), y);
    ctx.scale(s, s);
    ctx.lineWidth = 2;
    for (let k = 0; k < 6; k++) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath();
      ctx.ellipse(0, -15, 6, 12, 0, 0, 7);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, 7);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, 33, 0.3, 2.84);
    ctx.stroke();
    ctx.restore();
  }
  ctx.fillRect(0, 507, 1024, 5);
  const laceMap = keep(new THREE.CanvasTexture(lace));
  laceMap.colorSpace = THREE.SRGBColorSpace;
  laceMap.wrapS = THREE.RepeatWrapping;
  laceMap.repeat.set(3, 1);
  laceMap.anisotropy = 8;
  const gownMesh = new THREE.Mesh(gown, cloth("#ffffff", { map: laceMap, roughness: 0.48, sheen: 1, sheenColor: new THREE.Color("#ffdcb8"), sheenRoughness: 0.3 }));
  gownMesh.castShadow = gownMesh.receiveShadow = true;
  gownMesh.frustumCulled = false;
  bride.add(gownMesh);
  // Kerudung tipis dari sanggul
  const veil = keep(new THREE.PlaneGeometry(1, 1, 22, 26));
  const veilMesh = new THREE.Mesh(veil, cloth("#fffaf2", { transparent: true, opacity: 0.36, depthWrite: false, roughness: 0.6 }));
  veilMesh.frustumCulled = false;
  bride.add(veilMesh);

  function dress(time: number, spin: number, flare: number) {
    const p = gown.attributes.position;
    for (let r = 0, i = 0; r <= rings; r++) {
      const t = r / rings, e = t * t * (3 - 2 * t) * 0.35 + Math.pow(t, 0.8) * 0.65;
      const radius = 0.104 + e * (0.44 + flare * 0.13);
      const lag = -spin * t * t * 0.42;
      for (let s = 0; s <= around; s++, i++) {
        const a = (s / around) * Math.PI * 2, b = a + lag;
        const fold = (Math.cos(b * 11 + Math.sin(b * 3) * 0.7) * 0.6 + Math.cos(b * 19 + 1.3) * 0.22) * 0.05 * t
          + Math.sin(b * 3 - time * 2.6 + t * 2) * 0.018 * t * t;
        const back = Math.max(0, -Math.cos(a)), front = Math.max(0, Math.cos(a));
        const R = (radius + fold) * (1 + 0.3 * t * t * back - 0.34 * t * front);
        p.setXYZ(i, Math.sin(a) * R, GOWN_TOP - t * (GOWN_TOP - 0.012) + flare * 0.1 * t * t * (0.6 + 0.4 * Math.sin(b * 4)), Math.cos(a) * R * (0.78 + 0.22 * Math.min(1, t * 3)));
      }
    }
    p.needsUpdate = true;
    gown.computeVertexNormals();
    seam(gown, around, rings);
    const q = veil.attributes.position;
    for (let i = 0; i < q.count; i++) {
      const u = (i % 23) / 22 - 0.5, t = Math.floor(i / 23) / 26;
      // Melebar mengikuti punggung gaun supaya tidak menembusnya
      const y = 1.628 - t * 1.2 + flare * t * t * 0.14, g = THREE.MathUtils.clamp((GOWN_TOP - y) / GOWN_TOP, 0, 1);
      const skirt = (0.104 + g ** 0.8 * (0.46 + flare * 0.13)) * (1 + 0.3 * g * g) + 0.05 * g;
      const near = 0.135 - t * 0.02, far = skirt + 0.04, R = (near + far + Math.sqrt((near - far) ** 2 + 0.012)) / 2 + Math.cos(u * 34 + time) * 0.012 * (0.25 + t) + 0.02 * Math.sin(t * Math.PI);
      const a = Math.PI + u * (0.55 + 1.15 * Math.sqrt(t)) - spin * t * t * 0.3 + Math.sin(time * 1.9 + t * 4) * 0.05 * t;
      q.setXYZ(i, Math.sin(a) * R, y - (t < 0.1 ? u * u * 0.1 : 0.04 * u * u), Math.cos(a) * R);
    }
    q.needsUpdate = true;
    veil.computeVertexNormals();
  }

  // Lengan dan kaki; pengantin wanita berlengan renda panjang
  const sleeveL = limb(0.06, 0.046, 0.033, 0.29, 0.25, suit), sleeveR = limb(0.06, 0.046, 0.033, 0.29, 0.25, suit);
  const armR = limb(0.041, 0.03, 0.021, 0.265, 0.24, ivory), armL = limb(0.041, 0.03, 0.021, 0.265, 0.24, ivory);
  const legL = limb(0.082, 0.058, 0.045, 0.42, 0.4, suit), legR = limb(0.082, 0.058, 0.045, 0.42, 0.4, suit);
  const cuff = () => add(new THREE.CylinderGeometry(0.029, 0.034, 0.03, 18), shirt, group);
  const cuffs = [cuff(), cuff()];
  const hands = [hand(-1, 0.75, 1.1), hand(1, 0.25, 1.1), hand(1, 0.95, 0.92), hand(-1, 0.3, 0.92)];
  const shoeGeometry = keep(merge([new THREE.SphereGeometry(1, 20, 12).scale(0.044, 0.038, 0.125).translate(0, 0.034, 0.05), new THREE.BoxGeometry(0.064, 0.03, 0.06).translate(0, 0.014, -0.04)]));
  const shoes = [0, 1].map(() => { const m = new THREE.Mesh(shoeGeometry, shoe); m.castShadow = true; group.add(m); return m; });
  const basis = new THREE.Matrix4(), across = new THREE.Vector3();
  /** Letakkan tangan di pergelangan: jari ke arah `fingers`, telapak ke arah `palm`. */
  function grip(index: number, at: THREE.Vector3, fingers: THREE.Vector3, palm: THREE.Vector3) {
    fingers.normalize();
    palm.addScaledVector(fingers, -palm.dot(fingers)).normalize();
    hands[index].position.copy(at);
    hands[index].quaternion.setFromRotationMatrix(basis.makeBasis(across.crossVectors(fingers, palm), fingers, palm));
  }

  const smooth = THREE.MathUtils.smoothstep;
  return {
    group,
    /** Satu kalimat dansa 16 detik: waltz berputar, lalu pengantin wanita berputar di bawah lengan. */
    update(time: number) {
      const at = time % 16;
      const twirl = smooth(at, 10.4, 11.5) * (1 - smooth(at, 14, 15.2)); // seberapa jauh posisi putaran
      const turn = smooth(at, 11, 14.2);
      const twirlSpeed = turn > 0 && turn < 1 ? Math.sin(turn * Math.PI) : 0;
      const beat = time * Math.PI * 2 / 2.1; // satu birama tiga ketukan
      const rise = (0.5 - 0.5 * Math.cos(beat)) * 0.032;
      const sway = Math.sin(beat / 2);

      groom.position.set(0, rise, -0.24 - twirl * 0.05);
      groom.rotation.set(-0.015, 0, sway * 0.028);
      groomHead.rotation.set(0.12 + twirl * -0.1, 0.22 - twirl * 0.2, 0);
      bride.position.set(twirl * 0.06, rise * 1.1, 0.17 + twirl * 0.2);
      bride.rotation.set(0, Math.PI + turn * Math.PI * 4, -sway * 0.03);
      brideHead.rotation.set(-0.1, 0.3 * (1 - twirl), -0.08 * (1 - twirl));
      group.updateMatrixWorld(true);
      const spot = (parent: THREE.Object3D, p: V3) => group.worldToLocal(parent.localToWorld(v(p)));

      const turned = (p: V3) => v(p).applyQuaternion(bride.quaternion);
      const joined = v([0.48, 1.4 + sway * 0.03 + rise, -0.02]).lerp(v([0.07, 1.84, 0.12]), twirl);
      grip(0, sleeveL.aim(spot(groom, [0.162, 1.4, 0]), joined.clone().add(v([-0.03, -0.05, -0.035])), [0.1, -1, -0.5]), v([0.5, 0.85, 0.2]).lerp(v([0, 0.8, 0.6]), twirl), v([-0.1, 0.1, 1]).lerp(v([0, -0.6, 0.8]), twirl));
      grip(2, armR.aim(spot(bride, [-0.122, 1.35, 0]), joined.clone().add(v([-0.03, -0.035, 0.035])), [0.3, -1, 0.5]), v([0.75, 0.6, -0.12]).lerp(v([0.05, 1, -0.2]), twirl), v([0.05, -0.1, -1]), );
      const hold = v([-0.155, 1.2 + rise, 0.185]).lerp(v([-0.3, 1.0, 0.04]), twirl);
      grip(1, sleeveR.aim(spot(groom, [-0.162, 1.4, 0]), hold, [-1, -0.2, -0.2]), v([0.72, 0.12, 0.7]).lerp(v([-0.1, -0.8, 0.5]), twirl), v([0.7, 0, -0.72]).lerp(v([1, 0, 0.2]), twirl));
      const rest = v([-0.205, 1.462 + rise, -0.1]).lerp(spot(bride, [0.4, 1.12, 0.12]), twirl);
      grip(3, armL.aim(spot(bride, [0.122, 1.35, 0]), rest, [-1, -0.35, 0.3]), v([0.12, -0.02, -1]).lerp(turned([0.9, 0.1, 0.35]), twirl), v([0.1, -1, 0]).lerp(turned([0, -1, 0.2]), twirl));
      [sleeveL, sleeveR].forEach((s, i) => {
        cuffs[i].quaternion.copy(s.lower.quaternion);
        cuffs[i].position.copy(s.lower.position).addScaledVector(UP.clone().applyQuaternion(s.lower.quaternion), 0.262);
      });

      [legL, legR].forEach((leg, i) => {
        const phase = beat + i * Math.PI, side = i ? -1 : 1;
        const foot = new THREE.Vector3(side * 0.095 + Math.sin(phase) * 0.035, 0.075 + Math.max(0, Math.cos(phase)) * 0.045 + rise * 0.5, -0.25 - twirl * 0.05 + Math.sin(phase) * 0.12);
        leg.aim(spot(groom, [side * 0.074, 0.88, 0]), foot, [side * 0.15, 0, 1]);
        shoes[i].position.set(foot.x, foot.y - 0.07, foot.z);
        shoes[i].rotation.set(Math.max(0, Math.cos(phase)) * 0.28, side * 0.12, 0);
      });
      dress(time, 0.75 + twirlSpeed * 2.4, 0.16 + twirlSpeed * 0.75);
      return twirl;
    },
  };
}
