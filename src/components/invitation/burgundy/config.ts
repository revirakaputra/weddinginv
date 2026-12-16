export type EntranceConfig = {
  base: string;
  assets: { doors: string; room: string; backdrop: string; floralSpray: string };
  /** Sudut buka pintu (derajat). Positif = pintu terayun ke dalam, menjauhi tamu. */
  openAngle: number;
  /** Detik awal tiap fase. */
  timing: { doors: number; doorsEnd: number; camera: number; cameraEnd: number };
  particles: { desktop: number; mobile: number };
  petals: { desktop: number; mobile: number };
};

const base = "/themes/burgundy";

export const BURGUNDY: EntranceConfig = {
  base,
  assets: {
    doors: `${base}/pintu-mahoni.webp`,
    room: `${base}/lorong-senja.webp`,
    backdrop: `${base}/latar-burgundy.webp`,
    floralSpray: `${base}/rangkaian-mawar.webp`,
  },
  openAngle: 88,
  timing: { doors: 0.18, doorsEnd: 1.48, camera: 1.32, cameraEnd: 2.49 },
  particles: { desktop: 22, mobile: 10 },
  petals: { desktop: 10, mobile: 6 },
};

/** Kunci sessionStorage: tamu baru saja membuka pintu di halaman sampul, lanjutkan kamera tanpa menutup pintu lagi. */
export const continueKey = (id: string) => `pintu-terbuka:${id}`;
export const REVEAL_EVENT = "burgundy:revealed";

export const isMobile = () => typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches;
/** "Kurangi Gerakan" di HP: hanya gerak kamera yang dilewati; pintu, kelopak, dan teks tetap bergerak. */
export const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
