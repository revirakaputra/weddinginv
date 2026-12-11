// Perkiraan pemakaian kuota hosting gratis. Angka ini KASAR (dari ukuran halaman aplikasi),
// gunakan hanya sebagai peringatan dini. Angka resmi: dashboard Netlify → Usage & billing.
import { usingR2 } from "./storage";

export const NETLIFY_FREE_CREDITS = 300;
/** Kredit yang disisihkan untuk deploy (±4 deploy × 15 kredit per bulan). */
export const DEPLOY_RESERVE = 60;
/** Perkiraan kredit per 1.000 tamu membuka undangan; lebih kecil bila foto diambil langsung dari R2. */
export const creditsPer1000Guests = () => (usingR2() ? 13 : 20);
export const AVG_PHOTO_MB = 0.3;
export const R2_FREE_GB = 10;

export function estimateUsage(opened: number, photos: number) {
  const per = creditsPer1000Guests();
  const credits = Math.round((opened / 1000) * per);
  const budget = NETLIFY_FREE_CREDITS - DEPLOY_RESERVE;
  const capacity = Math.floor((budget / per) * 1000);
  const pct = Math.min(100, Math.round((credits / budget) * 100));
  const storageMb = Math.round(photos * AVG_PHOTO_MB * 10) / 10;
  return { credits, budget, capacity, pct, storageMb, level: pct >= 90 ? "kritis" : pct >= 70 ? "waspada" : "aman" } as const;
}
