/**
 * object-position (dalam %) supaya titik fokus foto (fx, fy dalam 0-100) berada di tengah bingkai W×H
 * dengan object-fit: cover, sejauh tepi foto mengizinkan. Dipakai tema Sinema Kita dan pratinjau di dashboard.
 */
export function focusPosition(iw: number, ih: number, W: number, H: number, fx: number, fy: number): { x: number; y: number } {
  if (!(iw > 0 && ih > 0 && W > 0 && H > 0)) return { x: clamp(fx), y: clamp(fy) };
  const k = Math.max(W / iw, H / ih);
  const dw = iw * k, dh = ih * k;
  const axis = (d: number, view: number, f: number) => (d > view + 0.5 ? clamp(((f / 100) * d - view / 2) / (d - view) * 100) : 50);
  return { x: round2(axis(dw, W, fx)), y: round2(axis(dh, H, fy)) };
}

const clamp = (n: number) => Math.min(100, Math.max(0, n));
const round2 = (n: number) => Math.round(n * 100) / 100;

/** Bagian undangan yang memakai foto ke-i bila ada n foto (foto diulang bila kurang dari 7). */
export const SINEMA_SLOTS = ["opening", "couple", "quote", "events", "video", "rsvp", "closing"] as const;
export type SinemaSlot = (typeof SINEMA_SLOTS)[number];
export function slotPhotoIndex(slot: number, n: number) {
  if (n <= 0) return -1;
  // Penutup kembali ke foto pertama bila foto kurang dari 7, supaya undangan dibuka dan ditutup dengan foto yang sama.
  if (slot === SINEMA_SLOTS.length - 1 && n < SINEMA_SLOTS.length) return 0;
  return slot % n;
}
