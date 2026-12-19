// Toko showcase: kode diskon, pop-up promo, checkout, dan pemenuhan pesanan setelah lunas.
import type { Database, Db } from "./db";
import { AppError, createAccessLink, createOrder, getPackage, getUserByEmail, isTheme, type Theme } from "./services";
import { isLocale, type Locale } from "./format";
import { appUrl, isEmail, newId, nowIso } from "./util";
import { sendEmail } from "./email";
import { accessEmail } from "./i18n/storeEmail";

// ---------- Kode diskon ----------
export type DiscountRow = { code: string; percent: number; max_uses: number | null; used_count: number; expires_on: string | null; active: number; created_at: string };

export const normCode = (s: string) => s.trim().toUpperCase().replace(/\s+/g, "");
const todayWib = (now = new Date()) => new Date(now.getTime() + 7 * 3600000).toISOString().slice(0, 10);

export async function listDiscounts(db: Db) {
  return db.all<DiscountRow>("SELECT * FROM discount_codes ORDER BY created_at DESC");
}

export async function saveDiscount(db: Db, d: { code: string; percent: number; maxUses: number | null; expiresOn: string | null }) {
  const code = normCode(d.code);
  if (!/^[A-Z0-9_-]{3,24}$/.test(code)) throw new AppError("Kode 3–24 karakter: huruf, angka, - atau _.", "Code must be 3–24 characters: letters, digits, - or _.");
  if (!Number.isInteger(d.percent) || d.percent < 1 || d.percent > 100) throw new AppError("Diskon harus 1–100%.", "Discount must be 1–100%.");
  if (d.maxUses !== null && (!Number.isInteger(d.maxUses) || d.maxUses < 1)) throw new AppError("Batas pemakaian minimal 1.", "Usage limit must be at least 1.");
  if (d.expiresOn && !/^\d{4}-\d{2}-\d{2}$/.test(d.expiresOn)) throw new AppError("Tanggal tidak valid.", "Invalid date.");
  await db.run(
    `INSERT INTO discount_codes (code, percent, max_uses, expires_on, active) VALUES (?, ?, ?, ?, 1)
     ON CONFLICT(code) DO UPDATE SET percent = excluded.percent, max_uses = excluded.max_uses, expires_on = excluded.expires_on, active = 1`,
    code, d.percent, d.maxUses, d.expiresOn || null,
  );
  return code;
}
export async function setDiscountActive(db: Db, code: string, active: boolean) {
  await db.run("UPDATE discount_codes SET active = ? WHERE code = ?", active ? 1 : 0, normCode(code));
}
export async function deleteDiscount(db: Db, code: string) {
  await db.run("DELETE FROM discount_codes WHERE code = ? AND used_count = 0", normCode(code));
}

/** Mengembalikan diskon yang berlaku, atau alasan penolakan. */
export async function checkDiscount(db: Db, raw: string, now = new Date()): Promise<{ ok: true; code: string; percent: number } | { ok: false; reason: "unknown" | "inactive" | "expired" | "used_up" }> {
  const code = normCode(raw);
  const d = code ? await db.get<DiscountRow>("SELECT * FROM discount_codes WHERE code = ?", code) : undefined;
  if (!d) return { ok: false, reason: "unknown" };
  if (!d.active) return { ok: false, reason: "inactive" };
  if (d.expires_on && d.expires_on < todayWib(now)) return { ok: false, reason: "expired" };
  if (d.max_uses !== null && d.used_count >= d.max_uses) return { ok: false, reason: "used_up" };
  return { ok: true, code: d.code, percent: d.percent };
}

export const applyPercent = (price: number, percent: number) => {
  const discount = Math.round((price * percent) / 100);
  return { discount, amount: Math.max(0, price - discount) };
};

// ---------- Pop-up promo ----------
export type Promo = { enabled: boolean; title: { id: string; en: string }; body: { id: string; en: string }; code: string; cta: { id: string; en: string } };
export const DEFAULT_PROMO: Promo = {
  enabled: false,
  title: { id: "Diskon besar hari ini!", en: "Big sale today!" },
  body: { id: "Semua desain undangan diskon 60%. Gunakan kode di bawah saat membayar.", en: "60% off every invitation design. Use the code below at checkout." },
  code: "",
  cta: { id: "Lihat desain", en: "See designs" },
};
const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");
function parsePromo(raw: string | undefined): Promo {
  try {
    const p = JSON.parse(raw ?? "{}") as Partial<Record<keyof Promo, unknown>>;
    const pair = (v: unknown, d: { id: string; en: string }, max: number) => {
      const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
      return { id: str(o.id, max) || d.id, en: str(o.en, max) || d.en };
    };
    return {
      enabled: p.enabled === true,
      title: pair(p.title, DEFAULT_PROMO.title, 80),
      body: pair(p.body, DEFAULT_PROMO.body, 300),
      code: normCode(str(p.code, 24)),
      cta: pair(p.cta, DEFAULT_PROMO.cta, 30),
    };
  } catch {
    return DEFAULT_PROMO;
  }
}
export async function getPromo(db: Db) {
  return parsePromo((await db.get<{ value: string }>("SELECT value FROM settings WHERE key = 'promo'"))?.value);
}
export async function savePromo(db: Db, p: Promo) {
  const clean = parsePromo(JSON.stringify(p));
  await db.run("INSERT INTO settings (key, value) VALUES ('promo', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", JSON.stringify(clean));
  return clean;
}

// ---------- Checkout ----------
export type CheckoutRow = {
  id: string; email: string; name: string; couple_label: string; event_date: string; package_code: string; theme: Theme; locale: Locale;
  price_idr: number; discount_code: string | null; discount_idr: number; amount_idr: number;
  status: "pending" | "paid" | "failed" | "expired"; payment_type: string | null; event_id: string | null;
  email_sent_at: string | null; email_error: string | null; created_at: string; paid_at: string | null; design_slug: string | null;
  design_style: string | null;
};
export type CheckoutInput = { email: string; name: string; coupleLabel: string; eventDate: string; packageCode: string; design: string; locale: string; discountCode?: string };

export async function createCheckout(db: Db, input: CheckoutInput, now = new Date()): Promise<CheckoutRow> {
  const email = input.email.trim().toLowerCase();
  const name = input.name.trim().slice(0, 80);
  const couple = input.coupleLabel.trim().slice(0, 120);
  if (!isEmail(email)) throw new AppError("Email tidak valid.", "Invalid email address.");
  if (name.length < 2) throw new AppError("Nama pemesan wajib diisi.", "Please enter your name.");
  if (couple.length < 3) throw new AppError("Nama pasangan wajib diisi, misalnya “Rani & Arga”.", "Couple name is required, e.g. “Rani & Arga”.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.eventDate) || input.eventDate < todayWib(now)) throw new AppError("Tanggal acara tidak valid atau sudah lewat.", "The event date is invalid or in the past.");
  const design = await db.get<{ slug: string; theme: string; packages: string; style: string | null }>("SELECT slug, theme, packages, style FROM designs WHERE slug = ? AND published = 1", String(input.design ?? ""));
  if (!design || !isTheme(design.theme)) throw new AppError("Desain tidak dikenal.", "Unknown design.");
  if (!isLocale(input.locale)) throw new AppError("Bahasa tidak dikenal.", "Unknown language.");
  const pkg = await getPackage(db, input.packageCode);
  if (!pkg) throw new AppError("Paket tidak dikenal.", "Unknown package.");
  if (!design.packages.split(",").map((x) => x.trim()).includes(pkg.code)) throw new AppError("Paket ini tidak tersedia untuk desain tersebut.", "This package is not available for that design.");
  const seller = await getUserByEmail(db, email);
  if (seller && seller.role !== "client") throw new AppError("Gunakan email lain.", "Please use a different email.");

  let code: string | null = null;
  let percent = 0;
  if (input.discountCode?.trim()) {
    const d = await checkDiscount(db, input.discountCode, now);
    if (!d.ok) throw new AppError("Kode diskon tidak berlaku.", "This discount code is not valid.");
    code = d.code;
    percent = d.percent;
  }
  const { discount, amount } = applyPercent(pkg.price_idr, percent);
  const id = `UND-${now.getTime().toString(36).toUpperCase()}-${newId().slice(0, 6).toUpperCase()}`;
  await db.run(
    `INSERT INTO checkouts (id, email, name, couple_label, event_date, package_code, theme, design_slug, design_style, locale, price_idr, discount_code, discount_idr, amount_idr)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    id, email, name, couple, input.eventDate, pkg.code, design.theme, design.slug, design.style, input.locale, pkg.price_idr, code, discount, amount,
  );
  return (await getCheckout(db, id))!;
}

export async function getCheckout(db: Db, id: string) {
  return db.get<CheckoutRow>("SELECT * FROM checkouts WHERE id = ?", id);
}

export async function markCheckoutFailed(db: Db, id: string, status: "failed" | "expired") {
  await db.run("UPDATE checkouts SET status = ? WHERE id = ? AND status = 'pending'", status, id);
}

/**
 * Pesanan lunas → buat akun client + acara (langsung lunas, tema & bahasa sesuai pilihan),
 * lalu kirim email link akses. Aman dipanggil berkali-kali (webhook + halaman selesai).
 */
export async function fulfillCheckout(db: Database, id: string, paymentType: string | null): Promise<CheckoutRow | undefined> {
  const co = await getCheckout(db, id);
  if (!co) return undefined;
  if (co.status !== "paid") {
    const order = await createOrder(db, {
      coupleLabel: co.couple_label,
      clientEmail: co.email,
      clientName: co.name,
      packageCode: co.package_code,
      linkQuota: (await getPackage(db, co.package_code))?.default_quota ?? 10,
      eventDate: co.event_date,
      idempotencyKey: `toko:${co.id}`,
    });
    const won = await db.tx(async (t) => {
      const r = await t.run(
        "UPDATE checkouts SET status = 'paid', paid_at = ?, payment_type = ?, event_id = ? WHERE id = ? AND status != 'paid'",
        nowIso(), paymentType, order.eventId, id,
      );
      if (r.changes !== 1) return false;
      await t.run(
        "UPDATE events SET theme = ?, design_style = ?, invitation_locale = ?, payment_status = 'lunas', price_idr = ?, updated_at = ? WHERE id = ?",
        co.theme, co.design_style, co.locale, co.amount_idr, nowIso(), order.eventId,
      );
      if (co.discount_code) await t.run("UPDATE discount_codes SET used_count = used_count + 1 WHERE code = ?", co.discount_code);
      return true;
    });
    if (won) await sendAccessEmail(db, id);
  } else if (!co.email_sent_at) {
    await sendAccessEmail(db, id);
  }
  return getCheckout(db, id);
}

/** Mereset akun client pembeli: hapus kata sandi, sesi login, dan link akses lama, agar email
 *  berikutnya berisi link "buat kata sandi" baru. Hanya untuk akun client (bukan penjual/admin). */
export async function resetClientAccess(db: Db, checkoutId: string) {
  const co = await getCheckout(db, checkoutId);
  if (!co || co.status !== "paid" || !co.event_id) return { ok: false as const, error: "not_paid" };
  const user = await getUserByEmail(db, co.email);
  if (!user) return { ok: false as const, error: "no_user" };
  if (user.role !== "client") return { ok: false as const, error: "not_client" };
  await db.run("UPDATE users SET password_hash = NULL WHERE id = ?", user.id);
  await db.run("DELETE FROM auth_sessions WHERE user_id = ?", user.id);
  await db.run("DELETE FROM access_links WHERE user_id = ?", user.id);
  return { ok: true as const };
}

/** Mengirim (ulang) email berisi link masuk dashboard. Token tidak pernah dicatat ke log. */
export async function sendAccessEmail(db: Db, checkoutId: string) {
  const co = await getCheckout(db, checkoutId);
  if (!co || co.status !== "paid") return { ok: false as const, error: "not_paid" };
  const user = await getUserByEmail(db, co.email);
  if (!user) return { ok: false as const, error: "no_user" };
  const url = user.password_hash ? `${appUrl()}/masuk` : `${appUrl()}/masuk/${await createAccessLink(db, user.id)}`;
  const mail = accessEmail(co.locale, { name: co.name, couple: co.couple_label, url, hasPassword: !!user.password_hash, orderId: co.id, amount: co.amount_idr });
  const res = await sendEmail({ to: co.email, subject: mail.subject, html: mail.html, text: mail.text });
  if (res.ok) await db.run("UPDATE checkouts SET email_sent_at = ?, email_error = NULL WHERE id = ?", nowIso(), co.id);
  else await db.run("UPDATE checkouts SET email_error = ? WHERE id = ?", res.error.slice(0, 300), co.id);
  return res;
}

export async function paidCheckoutsByEvent(db: Db) {
  return db.all<Pick<CheckoutRow, "id" | "event_id" | "email_sent_at" | "email_error" | "discount_code" | "amount_idr" | "paid_at">>(
    "SELECT id, event_id, email_sent_at, email_error, discount_code, amount_idr, paid_at FROM checkouts WHERE status = 'paid'",
  );
}
