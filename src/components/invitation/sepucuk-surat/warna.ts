// Varian warna Sepucuk Surat. Satu desain, enam warna; tiap warna punya tema sendiri supaya tampil sebagai
// desain terpisah di toko dan di pilihan tema ("Sepucuk Surat Putih", "Sepucuk Surat Hitam", dst).
export const SURAT_WARNA = {
  "sepucuk-putih": { key: "putih", id: "Putih", en: "White", meja: "#ddd2c2" },
  "sepucuk-hitam": { key: "hitam", id: "Hitam", en: "Black", meja: "#dcd6cd" },
  "sepucuk-maroon": { key: "maroon", id: "Merah Maroon", en: "Maroon", meja: "#e6d5ca" },
  "sepucuk-midnight": { key: "midnight", id: "Midnight Blue", en: "Midnight Blue", meja: "#d6dbe4" },
  "sepucuk-pink": { key: "pink", id: "Soft Pink", en: "Soft Pink", meja: "#e2bfc1" },
  "sepucuk-cokelat": { key: "cokelat", id: "Dark Brown", en: "Dark Brown", meja: "#e0d2c1" },
} as const;
export type SuratTheme = keyof typeof SURAT_WARNA;
export type SuratWarna = (typeof SURAT_WARNA)[SuratTheme]["key"];
export const SURAT_THEMES = Object.keys(SURAT_WARNA) as SuratTheme[];
export const isSuratTheme = (t: string): t is SuratTheme => t in SURAT_WARNA;
export const suratWarna = (t: string): SuratWarna => (isSuratTheme(t) ? SURAT_WARNA[t].key : "putih");

export type Kata = { t: string; s: number };
// Kata bertitik (dr., Sp.OG, S.Farm.) dianggap gelar: lebih kecil dan huruf besar-kecilnya tidak diubah.
const gelar = (k: string) => /\./.test(k) && k.replace(/[.,]/g, "").length > 1;
export const kata = (t: string, loc: string): Kata[] => t.trim().split(/\s+/).filter(Boolean).map((k) => (gelar(k) ? { t: k, s: 0.74 } : { t: k.toLocaleUpperCase(loc), s: 1 }));
/** Inisial di segel: huruf pertama tiap nama, tanpa gelar. */
export function suratInitials(a: string, b: string, loc: string) {
  const h = (t: string) => (kata(t, loc).find((k) => k.s === 1) || { t: "?" }).t[0] ?? "?";
  return b ? `${h(a)}&${h(b)}` : h(a);
}
