// Parameter tema Vintage Burgundy. Tema lain cukup membuat objek serupa (aset, ukuran, waktu animasi).
// Angka posisi berasal dari scripts/assets/burgundy.py (meta.json): persen terhadap kanvas bingkai 1024x1535.

export type EntranceConfig = {
  base: string;
  assets: { frame: string; doorLeft: string; doorRight: string; backdrop: string; flowerLeft: string; flowerRight: string; branch: string };
  canvas: [number, number];
  /** Lubang bingkai [x0, y0, x1, y1] dalam persen. */
  hole: [number, number, number, number];
  hingeLeft: number;
  hingeRight: number;
  seam: number;
  /** Sudut buka pintu (derajat). Positif = pintu terayun ke dalam, menjauhi tamu. */
  openAngle: number;
  /** Detik awal tiap fase. */
  timing: { anticipation: number; doors: number; doorsEnd: number; camera: number; cameraEnd: number; reveal: number; revealEnd: number };
  cameraScale: number;
  particles: { desktop: number; mobile: number };
  petals: { desktop: number; mobile: number };
};

const base = "/themes/burgundy";

export const BURGUNDY: EntranceConfig = {
  base,
  assets: {
    frame: `${base}/frame.webp`,
    doorLeft: `${base}/door-left.webp`,
    doorRight: `${base}/door-right.webp`,
    backdrop: `${base}/backdrop.webp`,
    flowerLeft: `${base}/flower-left.webp`,
    flowerRight: `${base}/flower-right.webp`,
    branch: `${base}/flower-branch.webp`,
  },
  canvas: [1024, 1535],
  hole: [15.332, 14.202, 84.57, 98.893],
  hingeLeft: 14.551,
  hingeRight: 85.352,
  seam: 49.902,
  openAngle: 105,
  timing: { anticipation: 0, doors: 0.5, doorsEnd: 2.8, camera: 2.2, cameraEnd: 3.8, reveal: 3.8, revealEnd: 4.5 },
  cameraScale: 3.4,
  particles: { desktop: 22, mobile: 10 },
  petals: { desktop: 10, mobile: 6 },
};

/** Kunci sessionStorage: tamu baru saja membuka pintu di halaman sampul, lanjutkan kamera tanpa menutup pintu lagi. */
export const continueKey = (id: string) => `pintu-terbuka:${id}`;
export const REVEAL_EVENT = "burgundy:revealed";

export const isMobile = () => typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches;
export const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
