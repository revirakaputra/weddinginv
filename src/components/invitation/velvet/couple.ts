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

const GOWN_RINGS = 34, GOWN_SEGMENTS = 132, GOWN_TOP = 1.03;

export function createCouple(keep: Keep, small: boolean) {
  const group = new THREE.Group();
  const cloth = (color: string, o: THREE.MeshPhysicalMaterialParameters = {}) => keep(new THREE.MeshPhysicalMaterial({ color, roughness: 0.75, side: THREE.DoubleSide, ...o }));
  const suit = cloth("#0d0a11", { sheen: 0.35, sheenColor: new THREE.Color("#5a4c66"), sheenRoughness: 0.5 });
  const satin = cloth("#2b2430", { roughness: 0.28, clearcoat: 0.4 });
  const shirt = cloth("#fffaf2");
  const shoe = cloth("#0c090d", { roughness: 0.18, clearcoat: 1 });
  const skin = cloth("#d9a27c", { roughness: 0.6 });
  const hair = cloth("#24140f", { roughness: 0.5, sheen: 0.6, sheenColor: new THREE.Color("#8a5a3a") });
  const ivory = cloth("#fff3e6", { roughness: 0.5, sheen: 1, sheenColor: new THREE.Color("#ffe2c4"), sheenRoughness: 0.35 });
  const gold = cloth("#e7b55a", { metalness: 1, roughness: 0.25 });
  const lips = cloth("#b3463f");
  const ink = cloth("#2a1712");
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
  const hand = (material: THREE.Material) => add(merge([
    new THREE.SphereGeometry(1, 12, 10).scale(0.034, 0.05, 0.019),
    ...[-1.5, -0.5, 0.5, 1.5].map((i) => new THREE.CapsuleGeometry(0.0075, 0.05, 3, 6).rotateZ(-i * 0.09).translate(i * 0.0145, 0.068, 0)),
    new THREE.CapsuleGeometry(0.009, 0.035, 3, 6).rotateZ(0.75).translate(-0.038, 0.02, 0.004),
  ]), material, group);

  /** Kepala menghadap +z, pusat di titik asal. */
  function face(parent: THREE.Object3D, slim: number) {
    const skull = new THREE.SphereGeometry(1, 32, 28);
    const p = skull.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i), jaw = y < 0 ? 1 - 0.36 * y * y : 1;
      p.setXYZ(i, p.getX(i) * 0.083 * jaw * slim, y * 0.118, p.getZ(i) * 0.1 * (y < -0.2 ? 1 + 0.08 * y : 1));
    }
    skull.computeVertexNormals();
    add(merge([
      skull,
      new THREE.ConeGeometry(0.013, 0.045, 8).rotateX(-0.35).translate(0, -0.012, 0.104),
      ...[-1, 1].map((s) => new THREE.SphereGeometry(0.02, 10, 8).scale(0.45, 1, 0.75).translate(s * 0.083 * slim, -0.008, 0.002)),
    ]), skin, parent);
    // Mata terpejam, alis, dan senyum kecil
    const arc = (r: number, w: number, from: number, sweep: number) => new THREE.TorusGeometry(r, w, 5, 12, sweep).rotateZ(from);
    add(merge([-1, 1].flatMap((s) => [
      arc(0.016, 0.0022, Math.PI + 0.3, Math.PI - 0.6).rotateY(s * 0.33).translate(s * 0.032 * slim, 0.018, 0.0945),
      arc(0.024, 0.0024, 0.75, 1.65).rotateY(s * 0.33).translate(s * 0.033 * slim, 0.024, 0.093),
    ])), ink, parent);
    add(arc(0.021, 0.0036, Math.PI + 0.45, Math.PI - 0.9).translate(0, -0.039, 0.092), lips, parent);
  }

  // --- Pengantin pria, menghadap +z ---
  const groom = new THREE.Group();
  group.add(groom);
  add(lathe([[0.0, 0.8], [0.135, 0.81], [0.153, 0.9], [0.138, 1.08], [0.168, 1.26], [0.188, 1.38], [0.15, 1.475], [0.06, 1.515], [0, 1.52]], 0.64), suit, groom);
  add(merge([-1, 1].map((s) => new THREE.SphereGeometry(0.072, 18, 14).scale(1, 0.95, 0.95).translate(s * 0.168, 1.415, 0))), suit, groom);
  const panel = (points: [number, number][], z: (x: number, y: number) => number) => {
    const g = new THREE.ShapeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y))), 4);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, z(p.getX(i), p.getY(i)));
    g.computeVertexNormals();
    return g;
  };
  const chest = (x: number, y: number) => 0.116 - Math.max(0, y - 1.3) * 0.24 - x * x * 1.6;
  add(panel([[-0.062, 1.49], [0.062, 1.49], [0, 1.13]], (x, y) => chest(x, y) + 0.006), shirt, groom);
  add(merge([-1, 1].map((s) => panel([[s * 0.05, 1.5], [s * 0.105, 1.44], [s * 0.1, 1.36], [0, 1.09], [s * 0.012, 1.16]], (x, y) => chest(x, y) + 0.011))), satin, groom);
  add(merge([-1, 1].map((s) => new THREE.ConeGeometry(0.024, 0.052, 4).rotateZ(s * Math.PI / 2).scale(1, 1, 0.5).translate(s * 0.026, 1.488, 0.08))), satin, groom);
  add(new THREE.SphereGeometry(0.02, 12, 8).scale(1, 1, 0.6), ivory, groom, [0.118, 1.36, 0.098]);
  add(new THREE.CylinderGeometry(0.047, 0.056, 0.14, 16), skin, groom, [0, 1.545, 0.005]);
  add(new THREE.CylinderGeometry(0.057, 0.064, 0.05, 20, 1, true), shirt, groom, [0, 1.51, 0.004]);
  const tails = merge([-1, 1].map((s) => {
    const g = new THREE.PlaneGeometry(0.17, 0.5, 8, 10);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const t = 0.5 - p.getY(i) / 0.5, x = p.getX(i) * (1 - t * 0.35);
      p.setXYZ(i, s * 0.08 + x, 1 - t * 0.5, -0.104 - t * 0.02 + (s * 0.08 + x) ** 2 * 3.4);
    }
    g.computeVertexNormals();
    return g;
  }));
  add(tails, suit, groom);
  const groomHead = new THREE.Group();
  groomHead.position.set(0, 1.69, 0.016);
  groom.add(groomHead);
  face(groomHead, 1.04);
  add(merge([
    new THREE.SphereGeometry(1, 30, 18, 0, Math.PI * 2, 0, 1.75).scale(0.094, 0.128, 0.111).rotateX(-0.62).translate(0, 0.004, -0.009),
    new THREE.SphereGeometry(1, 20, 14).scale(0.06, 0.034, 0.05).rotateZ(-0.25).translate(-0.016, 0.106, 0.052),
    new THREE.SphereGeometry(1, 20, 14).scale(0.05, 0.03, 0.045).rotateZ(-0.5).translate(0.038, 0.099, 0.046),
  ]), hair, groomHead);

  // --- Pengantin wanita: kelompoknya diputar supaya menghadap pria ---
  const bride = new THREE.Group();
  group.add(bride);
  add(lathe([[0.118, 0.98], [0.102, 1.04], [0.112, 1.13], [0.132, 1.22], [0.14, 1.275], [0.128, 1.315]], 0.78), ivory, bride);
  add(lathe([[0.12, 1.28], [0.13, 1.34], [0.11, 1.39], [0.055, 1.425], [0.038, 1.46], [0.038, 1.55], [0, 1.56]], 0.74), skin, bride);
  add(merge([-1, 1].map((s) => new THREE.SphereGeometry(0.05, 16, 12).scale(1, 0.95, 0.9).translate(s * 0.126, 1.365, 0))), skin, bride);
  add(merge([-1, 1].map((s) => new THREE.SphereGeometry(0.056, 18, 14).scale(1.05, 1, 0.5).translate(s * 0.05, 1.258, 0.066))), ivory, bride);
  add(new THREE.TorusGeometry(0.107, 0.011, 8, 40).rotateX(Math.PI / 2).scale(1, 1.4, 0.78), gold, bride, [0, 1.035, 0]);
  add(new THREE.TorusGeometry(0.06, 0.0045, 6, 32).rotateX(1.2).scale(1, 1, 0.9), gold, bride, [0, 1.412, 0.018]);
  const brideHead = new THREE.Group();
  brideHead.position.set(0, 1.625, 0.016);
  bride.add(brideHead);
  face(brideHead, 0.95);
  add(merge([
    new THREE.SphereGeometry(1, 30, 18, 0, Math.PI * 2, 0, 1.7).scale(0.091, 0.128, 0.113).rotateX(-0.6).translate(0, 0.006, -0.01),
    new THREE.SphereGeometry(0.058, 22, 16).scale(1.1, 0.95, 0.9).translate(0, 0.045, -0.125),
    new THREE.TorusGeometry(0.042, 0.02, 10, 24).translate(0, 0.045, -0.142),
  ]), hair, brideHead);
  // Tiara mutiara
  add(merge(Array.from({ length: 11 }, (_, i) => {
    const a = (i / 10 - 0.5) * 2.3, h = 0.022 + 0.026 * Math.cos(a * 1.2) ** 2;
    return new THREE.ConeGeometry(0.008, h, 6).translate(Math.sin(a) * 0.088, 0.088 + h / 2, Math.cos(a) * 0.075 - 0.002);
  })), gold, brideHead);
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
  ctx.strokeStyle = ctx.fillStyle = "#dcae72";
  for (let i = 0; i < 16; i++) for (const [y, s] of [[462, 1], [380, 0.6], [318, 0.36]]) {
    ctx.save();
    ctx.translate(i * 64 + (s < 1 ? 32 : 0), y);
    ctx.scale(s, s);
    ctx.lineWidth = 2.4;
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
  ctx.fillRect(0, 503, 1024, 9);
  const laceMap = keep(new THREE.CanvasTexture(lace));
  laceMap.colorSpace = THREE.SRGBColorSpace;
  laceMap.wrapS = THREE.RepeatWrapping;
  laceMap.repeat.set(2, 1);
  laceMap.anisotropy = 8;
  const gownMesh = new THREE.Mesh(gown, cloth("#ffffff", { map: laceMap, roughness: 0.48, sheen: 1, sheenColor: new THREE.Color("#ffdcb8"), sheenRoughness: 0.3 }));
  gownMesh.castShadow = gownMesh.receiveShadow = true;
  gownMesh.frustumCulled = false;
  bride.add(gownMesh);
  // Kerudung tipis dari sanggul
  const veil = keep(new THREE.PlaneGeometry(1, 1, 22, 26));
  const veilMesh = new THREE.Mesh(veil, cloth("#fffaf2", { transparent: true, opacity: 0.42, depthWrite: false, roughness: 0.6 }));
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
    // Jahitan: samakan normal kolom pertama dan terakhir
    const n = gown.attributes.normal;
    for (let r = 0; r <= rings; r++) {
      const a = r * (around + 1), b = a + around;
      const x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1;
      n.setXYZ(a, x / l, y / l, z / l);
      n.setXYZ(b, x / l, y / l, z / l);
    }
    const q = veil.attributes.position;
    for (let i = 0; i < q.count; i++) {
      const u = (i % 23) / 22 - 0.5, t = Math.floor(i / 23) / 26;
      const width = 0.12 + t * 0.5, swing = -spin * t * t * 0.16;
      q.setXYZ(i,
        u * width * 1.5 + swing + Math.sin(time * 1.9 + t * 4) * 0.025 * t,
        1.69 - t * 1.18 + flare * t * t * 0.16,
        -0.13 - t * 0.2 - Math.sin(t * Math.PI) * 0.03 - flare * t * 0.18 + Math.cos(u * 22 + time) * 0.022 * (0.3 + t) + u * u * (0.3 + t * 0.5));
    }
    q.needsUpdate = true;
    veil.computeVertexNormals();
  }

  // Lengan dan kaki
  const sleeveL = limb(0.058, 0.044, 0.034, 0.29, 0.25, suit), sleeveR = limb(0.058, 0.044, 0.034, 0.29, 0.25, suit);
  const armR = limb(0.037, 0.028, 0.02, 0.265, 0.245, skin), armL = limb(0.037, 0.028, 0.02, 0.265, 0.245, skin);
  const legL = limb(0.088, 0.06, 0.044, 0.43, 0.42, suit), legR = limb(0.088, 0.06, 0.044, 0.43, 0.42, suit);
  const cuff = () => add(new THREE.CylinderGeometry(0.034, 0.036, 0.03, 16), shirt, group);
  const cuffs = [cuff(), cuff()];
  const hands = [hand(skin), hand(skin), hand(skin), hand(skin)];
  const shoeGeometry = keep(merge([new THREE.SphereGeometry(1, 20, 12).scale(0.046, 0.04, 0.125).translate(0, 0.034, 0.05), new THREE.BoxGeometry(0.07, 0.03, 0.07).translate(0, 0.012, -0.04)]));
  const shoes = [0, 1].map(() => { const m = new THREE.Mesh(shoeGeometry, shoe); m.castShadow = true; group.add(m); return m; });
  function grip(index: number, at: THREE.Vector3, towards: THREE.Object3D, roll: number) {
    hands[index].position.copy(at).addScaledVector(UP.clone().applyQuaternion(towards.quaternion), 0.025);
    hands[index].quaternion.copy(towards.quaternion);
    hands[index].rotateY(roll);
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

      const joined = v([0.5, 1.4 + sway * 0.03 + rise, -0.01]).lerp(v([0.1, 1.86, 0.12]), twirl);
      grip(0, sleeveL.aim(spot(groom, [0.172, 1.415, 0]), joined, [0.1, -1, -0.5]), sleeveL.lower, 1.4);
      grip(2, armR.aim(spot(bride, [-0.13, 1.365, 0]), joined.clone().add(v([0, 0.02, 0.015])), [0.3, -1, 0.5]), armR.lower, -1.4);
      const hold = v([-0.135, 1.2 + rise, 0.17]).lerp(v([-0.36, 1.02, 0.02]), twirl);
      grip(1, sleeveR.aim(spot(groom, [-0.172, 1.415, 0]), hold, [-1, 0.1, -0.2]), sleeveR.lower, 1.5);
      const rest = v([-0.215, 1.45 + rise, -0.19]).lerp(spot(bride, [0.36, 1.06, 0.16]), twirl);
      grip(3, armL.aim(spot(bride, [0.13, 1.365, 0]), rest, [-1, -0.7, 0.2]), armL.lower, 1.4);
      [sleeveL, sleeveR].forEach((s, i) => {
        cuffs[i].quaternion.copy(s.lower.quaternion);
        cuffs[i].position.copy(s.lower.position).addScaledVector(UP.clone().applyQuaternion(s.lower.quaternion), 0.25);
      });

      [legL, legR].forEach((leg, i) => {
        const phase = beat + i * Math.PI, side = i ? -1 : 1;
        const foot = new THREE.Vector3(side * 0.095 + Math.sin(phase) * 0.035, 0.075 + Math.max(0, Math.cos(phase)) * 0.045 + rise * 0.5, -0.25 - twirl * 0.05 + Math.sin(phase) * 0.12);
        leg.aim(spot(groom, [side * 0.08, 0.88, 0]), foot, [side * 0.15, 0, 1]);
        shoes[i].position.set(foot.x, foot.y - 0.07, foot.z);
        shoes[i].rotation.set(Math.max(0, Math.cos(phase)) * 0.28, side * 0.12, 0);
      });
      dress(time, 0.75 + twirlSpeed * 2.4, 0.16 + twirlSpeed * 0.75);
      return twirl;
    },
  };
}
