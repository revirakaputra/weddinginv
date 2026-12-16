// Katalog desain etalase: data dari tabel `designs`, pengaturan etalase dari tabel `settings`.
// Semua yang tampil di toko berasal dari sini, sehingga etalase tetap rapi dengan 2 maupun 100+ desain.
import type { Db } from "./db";
import { AppError, isTheme, listPackages, THEMES, type Theme } from "./services";
import type { Locale } from "./format";
import { parseDesignStyle, type DesignStyle } from "./designStyle";

// ---------- Desain ----------
export type DesignRow = {
  slug: string; theme: Theme; name_id: string; name_en: string; desc_id: string; desc_en: string;
  category: string; colors: string; packages: string; thumbnail_url: string | null; gallery: string;
  demo_url: string | null; featured: number; published: number; sort_order: number; published_at: string | null; created_at: string;
  style: string | null;
};

export type Design = {
  slug: string; theme: Theme; name: string; description: string; category: string; colors: string[];
  packages: ("klasik" | "potret")[]; thumbnail: string | null; gallery: string[]; demoUrl: string;
  featured: boolean; published: boolean; sortOrder: number; publishedAt: string | null;
  fromPrice: number; sales: number;
  style?: DesignStyle | null;
};

const PKGS = ["klasik", "potret"] as const;
const list = (s: string) => s.split(",").map((x) => x.trim().toLowerCase()).filter(Boolean);
const gallery = (s: string) => {
  try {
    const v = JSON.parse(s);
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && safeUrl(x)) : [];
  } catch {
    return [];
  }
};
/** Hanya path lokal (/...) atau https:// — mencegah javascript: dan sejenisnya. */
export const safeUrl = (u: string) => /^\/(?!\/)[^\s]*$/.test(u) || /^https:\/\/[^\s]+$/.test(u);

function toDesign(r: DesignRow, locale: Locale, prices: Record<string, number>, sales: Record<string, number>): Design {
  const packages = list(r.packages).filter((p): p is "klasik" | "potret" => (PKGS as readonly string[]).includes(p));
  return {
    slug: r.slug,
    theme: r.theme,
    style: parseDesignStyle(r.style),
    name: (locale === "en" ? r.name_en : r.name_id) || r.name_id,
    description: (locale === "en" ? r.desc_en : r.desc_id) || r.desc_id,
    category: r.category,
    colors: list(r.colors),
    packages,
    thumbnail: r.thumbnail_url && safeUrl(r.thumbnail_url) ? r.thumbnail_url : null,
    gallery: gallery(r.gallery),
    demoUrl: r.demo_url && safeUrl(r.demo_url) ? r.demo_url : `/desain/${r.slug}/pratinjau`,
    featured: !!r.featured,
    published: !!r.published,
    sortOrder: r.sort_order,
    publishedAt: r.published_at,
    fromPrice: Math.min(...packages.map((p) => prices[p] ?? Infinity)),
    sales: sales[r.slug] ?? 0,
  };
}

async function context(db: Db) {
  const prices = Object.fromEntries((await listPackages(db)).map((p) => [p.code, p.price_idr]));
  const sales = Object.fromEntries(
    (await db.all<{ s: string; n: number }>("SELECT design_slug AS s, COUNT(*) AS n FROM checkouts WHERE status = 'paid' AND design_slug IS NOT NULL GROUP BY design_slug")).map((r) => [r.s, r.n]),
  );
  return { prices, sales };
}

/** Desain yang sudah terbit (publik). Desain tanpa paket yang valid tidak ditampilkan. */
export async function publishedDesigns(db: Db, locale: Locale): Promise<Design[]> {
  const rows = await db.all<DesignRow>("SELECT * FROM designs WHERE published = 1 ORDER BY sort_order, published_at DESC, slug");
  const { prices, sales } = await context(db);
  return rows.filter((r) => isTheme(r.theme)).map((r) => toDesign(r, locale, prices, sales)).filter((d) => d.packages.length > 0);
}

export async function getPublishedDesign(db: Db, slug: string, locale: Locale) {
  return (await publishedDesigns(db, locale)).find((d) => d.slug === slug) ?? null;
}

export async function allDesignRows(db: Db) {
  return db.all<DesignRow>("SELECT * FROM designs ORDER BY sort_order, created_at DESC");
}
export async function getDesignRow(db: Db, slug: string) {
  return db.get<DesignRow>("SELECT * FROM designs WHERE slug = ?", slug);
}

export type DesignInput = {
  slug: string; theme: string; nameId: string; nameEn: string; descId: string; descEn: string; category: string;
  colors: string; packages: string[]; thumbnail: string; gallery: string; demoUrl: string;
  featured: boolean; published: boolean; sortOrder: number;
};

export const normSlug = (s: string) => s.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const normKey = (s: string) => s.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

export async function saveDesign(db: Db, input: DesignInput, isNew: boolean) {
  const slug = normSlug(input.slug);
  if (!/^[a-z0-9][a-z0-9-]{1,47}$/.test(slug)) throw new AppError("Slug 2–48 karakter: huruf kecil, angka, tanda -.", "Slug must be 2–48 characters: lowercase letters, digits, dashes.");
  if (!isTheme(input.theme)) throw new AppError("Template tampilan tidak dikenal.", "Unknown layout template.");
  const nameId = input.nameId.trim().slice(0, 80);
  if (!nameId) throw new AppError("Nama desain wajib diisi.", "Design name is required.");
  const pk = input.packages.filter((p) => (PKGS as readonly string[]).includes(p));
  if (!pk.length) throw new AppError("Pilih minimal satu paket.", "Choose at least one package.");
  const category = normKey(input.category) || "classic";
  const colors = input.colors.split(",").map(normKey).filter(Boolean).slice(0, 8).join(",");
  const thumb = input.thumbnail.trim();
  if (thumb && !safeUrl(thumb)) throw new AppError("URL thumbnail harus diawali / atau https://.", "Thumbnail URL must start with / or https://.");
  const demo = input.demoUrl.trim();
  if (demo && !safeUrl(demo)) throw new AppError("URL demo harus diawali / atau https://.", "Demo URL must start with / or https://.");
  const gal = input.gallery.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  const bad = gal.find((u) => !safeUrl(u));
  if (bad) throw new AppError(`URL galeri tidak valid: ${bad}`, `Invalid gallery URL: ${bad}`);
  if (!Number.isInteger(input.sortOrder) || input.sortOrder < 0 || input.sortOrder > 100000) throw new AppError("Urutan harus angka 0–100000.", "Display order must be 0–100000.");

  const existing = await getDesignRow(db, slug);
  if (isNew && existing) throw new AppError("Slug sudah dipakai desain lain.", "That slug is already used.");
  if (!isNew && !existing) throw new AppError("Desain tidak ditemukan.", "Design not found.");
  if (existing?.style) throw new AppError("Desain Studio dikunci sesuai versi yang disetujui.", "Studio designs are locked to their approved version.");
  const publishedAt = input.published ? existing?.published_at ?? new Date().toISOString() : existing?.published_at ?? null;
  const vals = [
    input.theme, nameId, input.nameEn.trim().slice(0, 80) || nameId, input.descId.trim().slice(0, 600), input.descEn.trim().slice(0, 600),
    category, colors, pk.join(","), thumb || null, JSON.stringify(gal.slice(0, 12)), demo || null,
    input.featured ? 1 : 0, input.published ? 1 : 0, input.sortOrder, publishedAt,
  ];
  if (isNew) {
    await db.run(
      `INSERT INTO designs (theme, name_id, name_en, desc_id, desc_en, category, colors, packages, thumbnail_url, gallery, demo_url, featured, published, sort_order, published_at, slug)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ...vals, slug,
    );
  } else {
    await db.run(
      `UPDATE designs SET theme = ?, name_id = ?, name_en = ?, desc_id = ?, desc_en = ?, category = ?, colors = ?, packages = ?, thumbnail_url = ?,
       gallery = ?, demo_url = ?, featured = ?, published = ?, sort_order = ?, published_at = ? WHERE slug = ?`,
      ...vals, slug,
    );
  }
  return slug;
}

export { THEMES };

// ---------- Kategori & warna ----------
const CATEGORY_LABELS: Record<string, [string, string]> = {
  classic: ["Klasik", "Classic"],
  modern: ["Modern", "Modern"],
  vintage: ["Vintage", "Vintage"],
  floral: ["Floral", "Floral"],
  minimalist: ["Minimalis", "Minimalist"],
  traditional: ["Tradisional", "Traditional"],
  luxury: ["Mewah", "Luxury"],
  rustic: ["Rustic", "Rustic"],
  islamic: ["Islami", "Islamic"],
};
const COLOR_LABELS: Record<string, [string, string, string]> = {
  cream: ["Krem", "Cream", "#efe4cc"],
  gold: ["Emas", "Gold", "#c6a45f"],
  sage: ["Hijau sage", "Sage", "#8d9660"],
  burgundy: ["Marun", "Burgundy", "#6d1a2a"],
  white: ["Putih", "White", "#ffffff"],
  black: ["Hitam", "Black", "#1f1f1f"],
  coral: ["Koral", "Coral", "#e2634c"],
  pink: ["Merah muda", "Pink", "#e8a7b6"],
  blue: ["Biru", "Blue", "#5b7fa8"],
  navy: ["Navy", "Navy", "#1f2f4d"],
  green: ["Hijau", "Green", "#3f6b4a"],
  brown: ["Cokelat", "Brown", "#7a5233"],
  purple: ["Ungu", "Purple", "#6e4f8f"],
};
const titleCase = (k: string) => k.split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
export const categoryLabel = (k: string, l: Locale) => CATEGORY_LABELS[k]?.[l === "en" ? 1 : 0] ?? titleCase(k);
export const colorLabel = (k: string, l: Locale) => COLOR_LABELS[k]?.[l === "en" ? 1 : 0] ?? titleCase(k);
export const colorSwatch = (k: string) => COLOR_LABELS[k]?.[2] ?? null;

/** Kategori yang punya desain terbit, dengan jumlah dan contoh desain untuk thumbnail. */
export function categoriesOf(designs: Design[]) {
  const map = new Map<string, Design[]>();
  for (const d of designs) map.set(d.category, [...(map.get(d.category) ?? []), d]);
  return [...map.entries()].map(([key, ds]) => ({ key, count: ds.length, sample: ds[0] })).sort((a, b) => b.count - a.count || a.key.localeCompare(b.key));
}
export const colorsOf = (designs: Design[]) => [...new Set(designs.flatMap((d) => d.colors))].sort();

// ---------- Filter, urutan, halaman ----------
export const SORTS = ["newest", "oldest", "name-asc", "name-desc", "price-asc", "price-desc", "popular"] as const;
export type Sort = (typeof SORTS)[number];
export type CatalogQuery = { q?: string; category?: string; color?: string; pkg?: string; sort?: string; page?: number };
export const PAGE_SIZE = 16;

/** Popularitas hanya ditawarkan bila memang ada data penjualan. */
export const hasPopularity = (designs: Design[]) => designs.some((d) => d.sales > 0);

export function filterDesigns(designs: Design[], q: CatalogQuery, locale: Locale) {
  const needle = (q.q ?? "").trim().toLowerCase();
  let r = designs.filter((d) => {
    if (needle && !`${d.name} ${d.description} ${categoryLabel(d.category, locale)} ${d.colors.map((c) => colorLabel(c, locale)).join(" ")}`.toLowerCase().includes(needle)) return false;
    if (q.category && d.category !== q.category) return false;
    if (q.color && !d.colors.includes(q.color)) return false;
    if (q.pkg && !d.packages.includes(q.pkg as "klasik")) return false;
    return true;
  });
  const sort: Sort = (SORTS as readonly string[]).includes(q.sort ?? "") ? (q.sort as Sort) : "newest";
  const time = (d: Design) => d.publishedAt ?? "";
  const cmp: Record<Sort, (a: Design, b: Design) => number> = {
    newest: (a, b) => time(b).localeCompare(time(a)),
    oldest: (a, b) => time(a).localeCompare(time(b)),
    "name-asc": (a, b) => a.name.localeCompare(b.name, locale),
    "name-desc": (a, b) => b.name.localeCompare(a.name, locale),
    "price-asc": (a, b) => a.fromPrice - b.fromPrice,
    "price-desc": (a, b) => b.fromPrice - a.fromPrice,
    popular: (a, b) => b.sales - a.sales,
  };
  r = [...r].sort((a, b) => cmp[sort](a, b) || a.sortOrder - b.sortOrder || a.slug.localeCompare(b.slug));
  const total = r.length;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(Math.max(1, Math.floor(q.page ?? 1)), pages);
  return { items: r.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), total, page, pages, sort };
}

/** Desain terbaru — hanya bila tidak sekadar mengulang daftar unggulan. */
export function newArrivals(designs: Design[], featured: Design[], limit = 8) {
  const recent = [...designs].sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? "")).slice(0, limit);
  const f = new Set(featured.map((d) => d.slug));
  return recent.filter((d) => !f.has(d.slug)).length >= 2 ? recent : [];
}

export function relatedDesigns(designs: Design[], d: Design, limit = 4) {
  const others = designs.filter((x) => x.slug !== d.slug);
  return [...others.filter((x) => x.category === d.category), ...others.filter((x) => x.category !== d.category)].slice(0, limit);
}

// ---------- Pengaturan etalase ----------
type L = { id: string; en: string };
export type Banner = { label: L; title: L; body: L; cta: L; ctaUrl: string; cta2: L; cta2Url: string; design: string; image: string };
export type Storefront = {
  announcement: { enabled: boolean; text: L; link: string; linkLabel: L };
  banners: Banner[];
  support: { whatsapp: string; email: string; instagram: string; tiktok: string };
  about: L;
  privacy: L;
  terms: L;
};
const l = (v: unknown, max = 400): L => {
  const o = (v ?? {}) as Partial<L>;
  return { id: String(o.id ?? "").trim().slice(0, max), en: String(o.en ?? "").trim().slice(0, max) };
};
const s = (v: unknown, max = 300) => String(v ?? "").trim().slice(0, max);
const url = (v: unknown) => {
  const u = s(v);
  return u && safeUrl(u) ? u : "";
};

export const EMPTY_STOREFRONT: Storefront = {
  announcement: { enabled: false, text: { id: "", en: "" }, link: "", linkLabel: { id: "", en: "" } },
  banners: [],
  support: { whatsapp: "", email: "", instagram: "", tiktok: "" },
  about: { id: "", en: "" },
  privacy: { id: "", en: "" },
  terms: { id: "", en: "" },
};

export function cleanStorefront(raw: unknown): Storefront {
  const o = (raw ?? {}) as Record<string, unknown>;
  const a = (o.announcement ?? {}) as Record<string, unknown>;
  const sup = (o.support ?? {}) as Record<string, unknown>;
  const banners = (Array.isArray(o.banners) ? o.banners : []).slice(0, 8).map((b0): Banner => {
    const b = (b0 ?? {}) as Record<string, unknown>;
    return {
      label: l(b.label, 60), title: l(b.title, 120), body: l(b.body, 300), cta: l(b.cta, 40), ctaUrl: url(b.ctaUrl),
      cta2: l(b.cta2, 40), cta2Url: url(b.cta2Url), design: normSlug(s(b.design, 48)), image: url(b.image),
    };
  }).filter((b) => b.title.id || b.title.en);
  const wa = s(sup.whatsapp, 20).replace(/[^\d]/g, "");
  const email = s(sup.email, 120);
  const handle = (v: unknown) => s(v, 40).replace(/^@/, "").replace(/[^A-Za-z0-9._]/g, "");
  return {
    announcement: { enabled: !!a.enabled, text: l(a.text, 160), link: url(a.link), linkLabel: l(a.linkLabel, 40) },
    banners,
    support: { whatsapp: wa.startsWith("0") ? "62" + wa.slice(1) : wa, email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : "", instagram: handle(sup.instagram), tiktok: handle(sup.tiktok) },
    about: l(o.about, 300),
    privacy: l(o.privacy, 20000),
    terms: l(o.terms, 20000),
  };
}

export async function getStorefront(db: Db): Promise<Storefront> {
  const r = await db.get<{ value: string }>("SELECT value FROM settings WHERE key = 'storefront'");
  if (!r) return EMPTY_STOREFRONT;
  try {
    return cleanStorefront(JSON.parse(r.value));
  } catch {
    return EMPTY_STOREFRONT;
  }
}
export async function saveStorefront(db: Db, v: unknown) {
  const clean = cleanStorefront(v);
  await db.run("INSERT INTO settings (key, value) VALUES ('storefront', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", JSON.stringify(clean));
  return clean;
}

export const pick = (v: L, locale: Locale) => (locale === "en" ? v.en || v.id : v.id || v.en);
