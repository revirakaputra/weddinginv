import type { Db } from "./db";
import type { Locale } from "./format";

/** Nama desain untuk pesanan/email (tetap ada walau desain kemudian disembunyikan). */
export async function designName(db: Db, slug: string, locale: Locale) {
  const r = await db.get<{ name_id: string; name_en: string }>("SELECT name_id, name_en FROM designs WHERE slug = ?", slug);
  return r ? (locale === "en" ? r.name_en || r.name_id : r.name_id) : null;
}
