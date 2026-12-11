// Fungsi format dan aturan teks yang aman dipakai di server maupun browser.

export type Locale = "id" | "en";
export const LOCALES: Locale[] = ["id", "en"];
export const isLocale = (v: unknown): v is Locale => v === "id" || v === "en";
const intl = (l: Locale) => (l === "en" ? "en-GB" : "id-ID");

export const TIMEZONES: { value: string; label: string; abbr: string }[] = [
  { value: "Asia/Jakarta", label: "WIB (Asia/Jakarta)", abbr: "WIB" },
  { value: "Asia/Makassar", label: "WITA (Asia/Makassar)", abbr: "WITA" },
  { value: "Asia/Jayapura", label: "WIT (Asia/Jayapura)", abbr: "WIT" },
];

export function tzAbbr(tz: string) {
  return TIMEZONES.find((t) => t.value === tz)?.abbr ?? tz;
}

export function formatRupiah(n: number) {
  return "Rp" + new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 }).format(n);
}

/** "2027-02-14" -> "Minggu, 14 Februari 2027" */
export function formatTanggal(ymd: string | null | undefined, withDay = true, locale: Locale = "id") {
  if (!ymd) return "-";
  const [y, m, d] = ymd.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12));
  return new Intl.DateTimeFormat(intl(locale), {
    timeZone: "UTC",
    weekday: withDay ? "long" : undefined,
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(dt);
}

export function formatHari(ymd: string, locale: Locale = "id") {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Intl.DateTimeFormat(intl(locale), { timeZone: "UTC", weekday: "long" }).format(new Date(Date.UTC(y, m - 1, d, 12)));
}

/** "09:30" -> "09.30" (Indonesia) / "09:30" (English) */
export function formatJam(hm: string | null | undefined, locale: Locale = "id") {
  if (!hm) return "-";
  return locale === "en" ? hm : hm.replace(":", ".");
}

export function formatWaktuIso(iso: string | null | undefined, locale: Locale = "id") {
  if (!iso) return "-";
  return new Intl.DateTimeFormat(intl(locale), {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso)) + " WIB";
}

/** Tanggal hari ini (YYYY-MM-DD) di zona WIB. */
export function todayWib(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(now);
}

export function addDays(ymd: string, days: number) {
  const [y, m, d] = ymd.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

export function daysBetween(fromYmd: string, toYmd: string) {
  const a = Date.parse(fromYmd + "T00:00:00Z");
  const b = Date.parse(toYmd + "T00:00:00Z");
  return Math.round((b - a) / 86400000);
}

export type EventStatus = "aktif" | "segera" | "kedaluwarsa";

export function eventStatus(activeUntil: string, now = new Date()): EventStatus {
  const today = todayWib(now);
  if (today > activeUntil) return "kedaluwarsa";
  if (daysBetween(today, activeUntil) <= 7) return "segera";
  return "aktif";
}

export const STATUS_LABEL: Record<EventStatus, string> = {
  aktif: "Aktif",
  segera: "Segera berakhir",
  kedaluwarsa: "Kedaluwarsa",
};
export const STATUS_LABEL_EN: Record<EventStatus, string> = {
  aktif: "Active",
  segera: "Ending soon",
  kedaluwarsa: "Expired",
};
export const statusLabel = (s: EventStatus, locale: Locale = "id") => (locale === "en" ? STATUS_LABEL_EN : STATUS_LABEL)[s];

/** Aturan sapaan tamu. */
export function salutation(name: string, pax: number, custom?: string | null, locale: Locale = "id") {
  const c = (custom ?? "").trim();
  if (c) return c;
  const n = name.trim();
  if (pax <= 1) return n;
  if (pax === 2) return locale === "en" ? `${n} & Partner` : `${n} & Pendamping`;
  if (/^(keluarga|family|the\s.+\sfamily$)/i.test(n)) return n;
  return locale === "en" ? `${n} & Family` : `${n} & Keluarga`;
}

export function paxLabel(pax: number, locale: Locale = "id") {
  if (locale === "en") return `Invitation for ${pax} ${pax === 1 ? "person" : "people"}`;
  return `Undangan untuk ${pax} orang`;
}

/** Normalisasi nomor WA Indonesia ke format internasional tanpa '+'. */
export function normalizeWhatsapp(raw: string): string | null {
  const digits = raw.replace(/[^\d+]/g, "").replace(/^\+/, "");
  if (!digits) return null;
  let n = digits;
  if (n.startsWith("0")) n = "62" + n.slice(1);
  else if (n.startsWith("8")) n = "62" + n;
  if (!/^\d{9,15}$/.test(n)) return null;
  return n;
}

/** Nama paket untuk tampilan (nama di database tetap dipakai sebagai acuan harga & kuota). */
export function packageName(code: string, locale: Locale = "id") {
  if (code === "potret") return locale === "en" ? "Portrait Package" : "Paket Potret";
  return locale === "en" ? "Classic Package" : "Paket Klasik";
}
