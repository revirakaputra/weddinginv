import { manualChannels } from "./salesChannels";
// Logika bisnis inti. Semua fungsi menerima koneksi DB agar bisa diuji.
// Otorisasi (siapa boleh memanggil) dilakukan oleh pemanggil di server actions.
import type { Database, Db } from "./db";
import { addDays, eventStatus, isLocale, salutation, type Locale } from "./format";
import { parseExtras, type Extras } from "./extras";
import { hashPassword, isEmail, newId, nowIso, randomToken, sha256 } from "./util";


export type User = { id: string; email: string; name: string; role: "admin" | "client"; password_hash: string | null; locale: Locale | null };
export type PackageRow = {
  code: "klasik" | "potret";
  name: string;
  description: string;
  price_idr: number;
  allows_photo: number;
  default_quota: number;
  default_active_days_after_event: number;
  allows_chat?: number;
};
export type EventRow = {
  id: string;
  owner_user_id: string;
  package_code: "klasik" | "potret";
  price_idr: number;
  payment_status: "belum" | "lunas";
  couple_label: string;
  bride_name: string;
  groom_name: string;
  greeting: string;
  event_date: string | null;
  event_time: string | null;
  timezone: string;
  venue_name: string;
  address: string;
  maps_url: string;
  lat: number | null;
  lng: number | null;
  help_whatsapp: string;
  photo_path: string | null;
  photo_focus_x: number;
  photo_focus_y: number;
  photo_version: number;
  link_quota: number;
  active_until: string;
  invitation_locale: Locale;
  extras: string;
  music_mode: "default" | "none" | "custom";
  music_path: string | null;
  music_version: number;
  video_youtube: string | null;
  video_path: string | null;
  video_type: string | null;
  video_version: number;
  theme: Theme;
  design_style: string | null;
  created_at: string;
  updated_at: string;
};
export const THEMES = ["klasik", "burgundy", "tirai-beludru", "taman-pegunungan", "minangkabau", "sakura-fuji", "taman-kertas", "malam-lentera", "gapura-bali", "wayang-kulit", "panggung-cat-air", "bilik-foto", "kamera-instan", "tuas-cinta", "cahaya-akad", "sinema-kita", "kabut-pagi", "sepucuk-putih", "sepucuk-hitam", "sepucuk-maroon", "sepucuk-midnight", "sepucuk-pink", "sepucuk-cokelat", "jalan-berdua"] as const;
export type Theme = (typeof THEMES)[number];
export const isTheme = (v: unknown): v is Theme => typeof v === "string" && (THEMES as readonly string[]).includes(v);

/** Nama tema untuk penjual: nama desain di katalog (slug = tema), atau kode tema bila tidak ada. */
export async function themeOptions(db: Db) {
  const rows = await db.all<{ slug: string; name: string }>(
    `SELECT slug, name_en AS name FROM designs WHERE slug IN (${THEMES.map(() => "?").join(", ")})`, ...THEMES,
  );
  const names = new Map(rows.map((r) => [r.slug, r.name]));
  return THEMES.map((code) => ({ code, name: names.get(code) || code }));
}
export type InvitationRow = {
  id: string;
  event_id: string;
  recipient_name: string;
  pax: number;
  custom_salutation: string;
  sent_at: string | null;
  rsvp: "belum" | "hadir" | "tidak";
  rsvp_at: string | null;
  rsvp_source: "tamu" | "manual" | null;
  active_session_id: string | null;
  activated_at: string | null;
  help_requested_at: string | null;
  created_at: string;
};

/** Error yang aman ditampilkan ke pengguna, dalam dua bahasa. `message` = Indonesia. */
export class AppError extends Error {
  en: string;
  constructor(id: string, en?: string) {
    super(id);
    this.en = en ?? id;
  }
  text(locale: "id" | "en") {
    return locale === "en" ? this.en : this.message;
  }
}

// ---------- Paket ----------
export async function listPackages(db: Db) {
  return db.all<PackageRow>("SELECT * FROM packages ORDER BY price_idr");
}
export async function getPackage(db: Db, code: string) {
  return db.get<PackageRow>("SELECT * FROM packages WHERE code = ?", code);
}
export async function updatePackage(db: Db, code: string, priceIdr: number, defaultQuota: number) {
  if (!Number.isInteger(priceIdr) || priceIdr < 0) throw new AppError("Harga harus berupa angka bulat ≥ 0.", "Price must be a whole number ≥ 0.");
  if (!Number.isInteger(defaultQuota) || defaultQuota < 1 || defaultQuota > 1000) throw new AppError("Kuota default harus 1–1000.", "Default quota must be 1–1000.");
  const r = await db.run("UPDATE packages SET price_idr = ?, default_quota = ? WHERE code = ?", priceIdr, defaultQuota, code);
  if (r.changes === 0) throw new AppError("Paket tidak ditemukan.", "Package not found.");
}

// ---------- Pengguna ----------
export async function getUserByEmail(db: Db, email: string) {
  return db.get<User>("SELECT * FROM users WHERE email = ?", email.trim());
}
export async function createAdmin(db: Db, email: string, name: string, password: string) {
  if (!isEmail(email)) throw new AppError("Email tidak valid.", "Invalid email.");
  if (password.length < 8) throw new AppError("Kata sandi minimal 8 karakter.", "Password must be at least 8 characters.");
  const existing = await getUserByEmail(db, email);
  if (existing) {
    if (existing.role !== "admin") throw new AppError("Email sudah dipakai akun client.", "This email is already used by a client account.");
    await db.run("UPDATE users SET password_hash = ?, name = ? WHERE id = ?", hashPassword(password), name, existing.id);
    return existing.id;
  }
  const id = newId();
  await db.run("INSERT INTO users (id, email, name, role, password_hash) VALUES (?, ?, ?, 'admin', ?)", id, email.trim(), name, hashPassword(password));
  return id;
}
export async function setPassword(db: Db, userId: string, password: string) {
  if (password.length < 8) throw new AppError("Kata sandi minimal 8 karakter.", "Password must be at least 8 characters.");
  await db.run("UPDATE users SET password_hash = ? WHERE id = ?", hashPassword(password), userId);
}

/** Membuat link akses sekali pakai (berlaku 7 hari). Token mentah hanya dikembalikan sekali. */
export async function createAccessLink(db: Db, userId: string) {
  const token = randomToken(24);
  await db.run(
    "INSERT INTO access_links (id, token_hash, user_id, expires_at) VALUES (?, ?, ?, ?)",
    newId(),
    sha256(token),
    userId,
    new Date(Date.now() + 7 * 86400000).toISOString(),
  );
  return token;
}
export async function peekAccessLink(db: Db, token: string) {
  return db.get<{ id: string; user_id: string; email: string; name: string }>(
    `SELECT a.*, u.email, u.name FROM access_links a JOIN users u ON u.id = a.user_id
     WHERE a.token_hash = ? AND a.used_at IS NULL AND a.expires_at > ?`,
    sha256(token),
    nowIso(),
  );
}
/** Memakai link akses secara atomik. Mengembalikan user_id atau null. */
export async function consumeAccessLink(db: Db, token: string): Promise<string | null> {
  const row = await peekAccessLink(db, token);
  if (!row) return null;
  const r = await db.run("UPDATE access_links SET used_at = ? WHERE id = ? AND used_at IS NULL", nowIso(), row.id);
  return r.changes === 1 ? row.user_id : null;
}

// ---------- Sesi login ----------
export async function createAuthSession(db: Db, userId: string) {
  const token = randomToken(32);
  await db.run(
    "INSERT INTO auth_sessions (id, token_hash, user_id, expires_at) VALUES (?, ?, ?, ?)",
    newId(),
    sha256(token),
    userId,
    new Date(Date.now() + 30 * 86400000).toISOString(),
  );
  return token;
}
export async function userFromSessionToken(db: Db, token: string | undefined): Promise<User | null> {
  if (!token) return null;
  const u = await db.get<User>(
    `SELECT u.* FROM auth_sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ? AND s.expires_at > ?`,
    sha256(token),
    nowIso(),
  );
  return u ?? null;
}
export async function deleteAuthSession(db: Db, token: string) {
  await db.run("DELETE FROM auth_sessions WHERE token_hash = ?", sha256(token));
}

// ---------- Pesanan / acara ----------
export type CreateOrderInput = {
  coupleLabel: string;
  /** Tema undangan; pesanan manual dari penjual (mis. dari Shopee). Bawaan: klasik. */
  theme?: string;
  /** Sudah dibayar di luar toko (pesanan manual dari penjual). */
  paid?: boolean;
  clientEmail: string;
  clientName?: string;
  packageCode: string;
  linkQuota: number;
  eventDate?: string;
  activeUntil?: string;
  external?: { channel: string; date: string; amount: string; fee: string };
  idempotencyKey: string;
};
export type CreateOrderResult = { eventId: string; userId: string; newUser: boolean; duplicate: boolean };

const isYmd = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s + "T00:00:00Z"));

/** Membuat/menghubungkan akun client + acara dalam satu transaksi. Idempoten berdasarkan idempotencyKey. */
export async function createOrder(db: Database, input: CreateOrderInput): Promise<CreateOrderResult> {
  const coupleLabel = input.coupleLabel.trim();
  const email = input.clientEmail.trim().toLowerCase();
  if (!input.idempotencyKey) throw new AppError("Formulir kedaluwarsa. Muat ulang halaman.", "This form has expired. Please reload the page.");
  const findDup = (d: Db) => d.get<{ id: string; owner_user_id: string }>("SELECT id, owner_user_id FROM events WHERE idempotency_key = ?", input.idempotencyKey);
  const dup = await findDup(db);
  if (dup) return { eventId: dup.id, userId: dup.owner_user_id, newUser: false, duplicate: true };

  if (coupleLabel.length < 3) throw new AppError("Nama pasangan wajib diisi, misalnya “Rani & Arga”.", "Couple name is required, e.g. “Rani & Arga”.");
  const theme = input.theme ?? "klasik";
  if (!isTheme(theme)) throw new AppError("Tema tidak dikenal.", "Unknown theme.");
  if (!isEmail(email)) throw new AppError("Email client tidak valid.", "Invalid client email.");
  const pkg = await getPackage(db, input.packageCode);
  if (!pkg) throw new AppError("Pilih paket Biasa atau Premium.", "Choose the Basic or Premium package.");
  if (!Number.isInteger(input.linkQuota) || input.linkQuota < 1 || input.linkQuota > 1000) throw new AppError("Kuota link harus 1–1000.", "Link quota must be 1–1000.");
  if (input.eventDate && !isYmd(input.eventDate)) throw new AppError("Tanggal acara tidak valid.", "Invalid event date.");
  let activeUntil = input.activeUntil?.trim();
  if (activeUntil) {
    if (!isYmd(activeUntil)) throw new AppError("Tanggal berakhir tidak valid.", "Invalid end date.");
  } else if (input.eventDate) {
    activeUntil = addDays(input.eventDate, pkg.default_active_days_after_event);
  } else {
    throw new AppError("Isi tanggal acara atau tanggal berakhir masa aktif.", "Fill in the event date or the active-until date.");
  }

  const sale = input.external;
  let paidAt: string | null = null;
  if (sale) {
    const date = new Date(sale.date + "T00:00:00+07:00");
    const money = /^[0-9]{1,12}$/;
    if (!input.paid || !manualChannels.includes(sale.channel) ||
        !money.test(sale.amount) || !money.test(sale.fee) || Number(sale.fee) > Number(sale.amount) ||
        !isYmd(sale.date) || new Date(sale.date + "T00:00:00Z").toISOString().slice(0, 10) !== sale.date ||
        date.getTime() > Date.now()) {
      throw new AppError("Periksa sumber, tanggal dan nominal pembayaran.", "Check the payment source, date and amounts. Fees cannot exceed the sale.");
    }
    paidAt = date.toISOString();
  }

  const [bride, groom] = coupleLabel.split(/\s*&\s*/);

  return db.tx(async (t): Promise<CreateOrderResult> => {
    // Cek ulang di dalam transaksi: dua klik bersamaan tidak membuat pesanan ganda.
    const again = await findDup(t);
    if (again) return { eventId: again.id, userId: again.owner_user_id, newUser: false, duplicate: true };
    let user = await getUserByEmail(t, email);
    let newUser = false;
    if (user && user.role !== "client") throw new AppError("Email tersebut milik akun penjual, gunakan email lain.", "That email belongs to a seller account; use another email.");
    if (!user) {
      const id = newId();
      await t.run("INSERT INTO users (id, email, name, role) VALUES (?, ?, ?, 'client')", id, email, input.clientName?.trim() || coupleLabel);
      user = (await getUserByEmail(t, email))!;
      newUser = true;
    }
    const eventId = newId();
    await t.run(
      `INSERT INTO events (id, owner_user_id, package_code, price_idr, couple_label, bride_name, groom_name, event_date, event_time, link_quota, active_until, idempotency_key, theme, payment_status,
        external_channel, external_paid_at, external_amount, external_fee, external_design, external_package)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      eventId, user.id, pkg.code, sale ? Number(sale.amount) : pkg.price_idr, coupleLabel, bride ?? "", groom ?? "", input.eventDate || null, input.eventDate ? "10:00" : null, input.linkQuota, activeUntil, input.idempotencyKey, theme, input.paid ? "lunas" : "belum",
      sale?.channel.trim() ?? null, paidAt, sale ? Number(sale.amount) : null, sale ? Number(sale.fee) : null,
      sale ? theme : null, sale ? pkg.code : null,
    );
    return { eventId, userId: user.id, newUser, duplicate: false };
  });
}

export async function getEvent(db: Db, id: string) {
  return db.get<EventRow>("SELECT * FROM events WHERE id = ?", id);
}
export async function eventsOfOwner(db: Db, userId: string) {
  return db.all<EventRow>("SELECT * FROM events WHERE owner_user_id = ? ORDER BY created_at DESC", userId);
}
export async function usedLinks(db: Db, eventId: string) {
  return (await db.get<{ n: number }>("SELECT COUNT(*) AS n FROM invitations WHERE event_id = ?", eventId))!.n;
}

export type OrderListRow = EventRow & { client_email: string; used: number };
export async function listOrders(db: Db, opts: { q?: string; pkg?: string; status?: string }) {
  const where: string[] = [];
  const params: string[] = [];
  if (opts.q) {
    where.push("(e.couple_label LIKE ? OR u.email LIKE ?)");
    params.push(`%${opts.q}%`, `%${opts.q}%`);
  }
  if (opts.pkg === "klasik" || opts.pkg === "potret") {
    where.push("e.package_code = ?");
    params.push(opts.pkg);
  }
  const rows = await db.all<OrderListRow>(
    `SELECT e.*, u.email AS client_email, (SELECT COUNT(*) FROM invitations i WHERE i.event_id = e.id) AS used
     FROM events e JOIN users u ON u.id = e.owner_user_id
     ${where.length ? "WHERE " + where.join(" AND ") : ""}
     ORDER BY e.created_at DESC`,
    ...params,
  );
  if (opts.status === "aktif" || opts.status === "segera" || opts.status === "kedaluwarsa") {
    return rows.filter((r) => eventStatus(r.active_until) === opts.status);
  }
  if (opts.status === "belum-bayar") return rows.filter((r) => r.payment_status === "belum");
  return rows;
}

export async function adminStats(db: Db) {
  const clients = (await db.get<{ n: number }>("SELECT COUNT(*) AS n FROM users WHERE role = 'client'"))!.n;
  const all = await db.all<{ active_until: string }>("SELECT active_until FROM events");
  let active = 0, soon = 0, expired = 0;
  for (const e of all) {
    const s = eventStatus(e.active_until);
    if (s === "kedaluwarsa") expired++;
    else {
      active++;
      if (s === "segera") soon++;
    }
  }
  return { clients, active, soon, expired, total: all.length };
}

/** Aktivitas undangan bulan berjalan (zona WIB) dan jumlah foto yang tersimpan. */
export async function monthlyUsage(db: Db, now = new Date(), period?: { start: string; end: string }) {
  const wib = new Date(now.getTime() + 7 * 3600000);
  const since = period?.start ?? new Date(Date.UTC(wib.getUTCFullYear(), wib.getUTCMonth(), 1) - 7 * 3600000).toISOString();
  const end = period?.end ?? new Date(Date.UTC(wib.getUTCFullYear(), wib.getUTCMonth() + 1, 1) - 7 * 3600000).toISOString();
  const usage = (await db.get<{
    opened: number; uniqueOpened: number; rsvp: number; events: number; photos: number; sent: number; repliedAmongOpened: number;
  }>(
    `WITH opened_links AS (
       SELECT invitation_id, COUNT(*) AS opens FROM guest_sessions
       WHERE created_at >= ? AND created_at < ? GROUP BY invitation_id
     )
     SELECT COALESCE(SUM(g.opens), 0) AS opened,
       COUNT(*) AS uniqueOpened, COUNT(DISTINCT i.event_id) AS events,
       COUNT(CASE WHEN i.rsvp_source = 'tamu' AND i.rsvp_at < ? THEN 1 END) AS repliedAmongOpened,
       (SELECT COUNT(*) FROM invitations WHERE rsvp_source = 'tamu' AND rsvp_at >= ? AND rsvp_at < ?) AS rsvp,
       (SELECT COUNT(*) FROM invitations WHERE sent_at >= ? AND sent_at < ?) AS sent,
       (SELECT COUNT(*) FROM events WHERE photo_path IS NOT NULL) AS photos
     FROM opened_links g JOIN invitations i ON i.id = g.invitation_id`,
    since, end, end, since, end, since, end,
  ))!;
  return { since, ...usage };
}

export async function updateOrderConfig(
  db: Database,
  eventId: string,
  input: { packageCode: string; linkQuota: number; activeUntil: string; paymentStatus: string; theme?: string },
) {
  if (input.theme !== undefined && !isTheme(input.theme)) throw new AppError("Tema tidak dikenal.", "Unknown theme.");
  const pkg = await getPackage(db, input.packageCode);
  if (!pkg) throw new AppError("Paket tidak dikenal.", "Unknown package.");
  if (!Number.isInteger(input.linkQuota) || input.linkQuota < 1 || input.linkQuota > 1000) throw new AppError("Kuota link harus 1–1000.", "Link quota must be 1–1000.");
  if (!isYmd(input.activeUntil)) throw new AppError("Tanggal berakhir tidak valid.", "Invalid end date.");
  if (input.paymentStatus !== "belum" && input.paymentStatus !== "lunas") throw new AppError("Status pembayaran tidak valid.", "Invalid payment status.");
  await db.tx(async (t) => {
    const used = await usedLinks(t, eventId);
    if (input.linkQuota < used) {
      throw new AppError(
        `Kuota tidak bisa dikurangi menjadi ${input.linkQuota} karena client sudah memakai ${used} link. Kuota minimal ${used}.`,
        `Quota cannot be reduced to ${input.linkQuota} because the client has already used ${used} links. Minimum quota is ${used}.`,
      );
    }
    const r = await t.run(
      "UPDATE events SET package_code = ?, link_quota = ?, active_until = ?, payment_status = ?, updated_at = ? WHERE id = ?",
      pkg.code, input.linkQuota, input.activeUntil, input.paymentStatus, nowIso(), eventId,
    );
    // Hanya penjual yang memanggil fungsi ini (lihat app/admin/actions.ts). Gaya desain studio dilepas bila tema diganti.
    if (r.changes > 0 && input.theme !== undefined) {
      await t.run("UPDATE events SET theme = ?, design_style = CASE WHEN theme = ? THEN design_style ELSE NULL END WHERE id = ?", input.theme, input.theme, eventId);
    }
    if (r.changes === 0) throw new AppError("Pesanan tidak ditemukan.", "Order not found.");
  });
}

export type EventDetailsInput = {
  brideName: string;
  groomName: string;
  greeting: string;
  eventDate: string;
  eventTime: string;
  timezone: string;
  venueName: string;
  address: string;
  mapsUrl: string;
  lat: number | null;
  lng: number | null;
  helpWhatsapp: string;
};
export async function updateEventDetails(db: Db, eventId: string, d: EventDetailsInput) {
  const couple = [d.brideName.trim(), d.groomName.trim()].filter(Boolean).join(" & ");
  await db.run(
    `UPDATE events SET bride_name = ?, groom_name = ?, couple_label = COALESCE(NULLIF(?, ''), couple_label), greeting = ?, event_date = ?, event_time = ?, timezone = ?,
     venue_name = ?, address = ?, maps_url = ?, lat = ?, lng = ?, help_whatsapp = ?, updated_at = ? WHERE id = ?`,
    d.brideName.trim(), d.groomName.trim(), couple, d.greeting.trim(), d.eventDate || null, d.eventTime || null, d.timezone,
    d.venueName.trim(), d.address.trim(), d.mapsUrl, d.lat, d.lng, d.helpWhatsapp, nowIso(), eventId,
  );
}

export async function saveFocus(db: Db, eventId: string, x: number, y: number) {
  await db.run("UPDATE events SET photo_focus_x = ?, photo_focus_y = ?, updated_at = ? WHERE id = ?", x, y, nowIso(), eventId);
}

// ---------- Undangan tamu ----------
export type GuestInput = { name: string; pax: number };
export type RowError = { index: number; message: string; en: string };

export function validateGuestRows(rows: GuestInput[]): RowError[] {
  const errs: RowError[] = [];
  rows.forEach((r, i) => {
    const name = (r.name ?? "").trim();
    if (!name) errs.push({ index: i, message: "Nama penerima wajib diisi.", en: "Recipient name is required." });
    else if (name.length > 120) errs.push({ index: i, message: "Nama terlalu panjang (maks. 120 karakter).", en: "Name is too long (max. 120 characters)." });
    if (!Number.isInteger(r.pax) || r.pax < 1 || r.pax > 50) errs.push({ index: i, message: "Jumlah orang harus angka 1–50.", en: "Number of people must be 1–50." });
  });
  return errs;
}

/** Menambah banyak tamu secara atomik: semua masuk atau tidak sama sekali. */
export async function addGuests(db: Database, eventId: string, rows: GuestInput[]) {
  if (rows.length === 0) throw new AppError("Tidak ada baris tamu untuk disimpan.", "There are no guest rows to save.");
  if (rows.length > 500) throw new AppError("Maksimal 500 baris sekali simpan.", "You can save at most 500 rows at a time.");
  const errs = validateGuestRows(rows);
  if (errs.length) return { ok: false as const, rowErrors: errs };
  try {
    const ids = await db.tx(async (t) => {
      const ev = await getEvent(t, eventId);
      if (!ev) throw new AppError("Acara tidak ditemukan.", "Event not found.");
      const used = await usedLinks(t, eventId);
      const left = ev.link_quota - used;
      if (rows.length > left) {
        throw new AppError(
          `Sisa kuota hanya ${left} link, sedangkan Anda menambahkan ${rows.length} tamu. Kurangi baris atau minta penjual menambah kuota.`,
          `Only ${left} links left, but you are adding ${rows.length} guests. Remove some rows or ask the seller for more quota.`,
        );
      }
      const out: string[] = [];
      for (const r of rows) {
        const id = newId();
        await t.run("INSERT INTO invitations (id, event_id, recipient_name, pax) VALUES (?, ?, ?, ?)", id, eventId, r.name.trim(), r.pax);
        await t.run("INSERT INTO invitation_links (token, invitation_id) VALUES (?, ?)", randomToken(32), id);
        out.push(id);
      }
      return out;
    });
    return { ok: true as const, ids };
  } catch (e) {
    if (e instanceof Error && e.message.includes("QUOTA_EXCEEDED")) {
      throw new AppError("Kuota link sudah habis. Tidak ada tamu yang disimpan.", "The link quota is used up. No guests were saved.");
    }
    throw e;
  }
}

export type GuestListRow = InvitationRow & { token: string };
export async function listGuests(db: Db, eventId: string) {
  return db.all<GuestListRow>(
    `SELECT i.*, l.token FROM invitations i JOIN invitation_links l ON l.invitation_id = i.id AND l.active = 1
     WHERE i.event_id = ? ORDER BY i.created_at, i.rowid`,
    eventId,
  );
}
export async function getInvitation(db: Db, id: string) {
  return db.get<InvitationRow>("SELECT * FROM invitations WHERE id = ?", id);
}
export async function activeToken(db: Db, invitationId: string) {
  return (await db.get<{ token: string }>("SELECT token FROM invitation_links WHERE invitation_id = ? AND active = 1", invitationId))?.token;
}

export async function updateGuest(db: Db, invId: string, d: { name: string; pax: number; customSalutation: string }) {
  const errs = validateGuestRows([{ name: d.name, pax: d.pax }]);
  if (errs.length) throw new AppError(errs.map((e) => e.message).join(" "), errs.map((e) => e.en).join(" "));
  if (d.customSalutation.length > 120) throw new AppError("Sapaan terlalu panjang (maks. 120 karakter).", "Salutation is too long (max. 120 characters).");
  await db.run("UPDATE invitations SET recipient_name = ?, pax = ?, custom_salutation = ? WHERE id = ?", d.name.trim(), d.pax, d.customSalutation.trim(), invId);
}
export async function setSent(db: Db, invId: string, sent: boolean) {
  await db.run("UPDATE invitations SET sent_at = ? WHERE id = ?", sent ? nowIso() : null, invId);
}
export async function setRsvpManual(db: Db, invId: string, rsvp: "belum" | "hadir" | "tidak") {
  await db.run(
    "UPDATE invitations SET rsvp = ?, rsvp_at = ?, rsvp_source = ? WHERE id = ?",
    rsvp,
    rsvp === "belum" ? null : nowIso(),
    rsvp === "belum" ? null : "manual",
    invId,
  );
}
/** Hapus hanya untuk tamu yang belum dikirimi, belum diaktifkan, dan belum menjawab (salah input). */
export async function deleteGuest(db: Database, invId: string) {
  await db.tx(async (t) => {
    const inv = await t.get<{ id: string }>(
      "SELECT id FROM invitations WHERE id = ? AND sent_at IS NULL AND activated_at IS NULL AND rsvp = 'belum'",
      invId,
    );
    if (!inv) throw new AppError("Tamu yang sudah dikirimi, sudah membuka, atau sudah menjawab tidak bisa dihapus.", "Guests who were already sent, opened, or replied cannot be deleted.");
    // Hapus turunan secara eksplisit (tidak bergantung pada PRAGMA foreign_keys per koneksi).
    await t.run("DELETE FROM guest_sessions WHERE invitation_id = ?", invId);
    await t.run("DELETE FROM invitation_links WHERE invitation_id = ?", invId);
    await t.run("DELETE FROM invitations WHERE id = ?", invId);
  });
}

async function revokeSessions(t: Db, invId: string) {
  await t.run("UPDATE guest_sessions SET revoked_at = ? WHERE invitation_id = ? AND revoked_at IS NULL", nowIso(), invId);
  await t.run("UPDATE invitations SET active_session_id = NULL, activated_at = NULL, help_requested_at = NULL WHERE id = ?", invId);
}

/** Reset akses: cabut sesi aktif; URL, nama, dan RSVP tetap. */
export async function resetAccess(db: Database, invId: string) {
  await db.tx((t) => revokeSessions(t, invId));
}

/** Ganti link: cabut sesi, matikan URL lama, buat URL baru. Kuota tidak bertambah. */
export async function replaceLink(db: Database, invId: string) {
  return db.tx(async (t) => {
    await revokeSessions(t, invId);
    await t.run("UPDATE invitation_links SET active = 0, revoked_at = ? WHERE invitation_id = ? AND active = 1", nowIso(), invId);
    const token = randomToken(32);
    await t.run("INSERT INTO invitation_links (token, invitation_id) VALUES (?, ?)", token, invId);
    return token;
  });
}

// ---------- Akses tamu ----------
export type GuestView =
  | { kind: "invalid" }
  | { kind: "expired"; event: EventRow }
  | { kind: "cover"; event: EventRow; inv: InvitationRow }
  | { kind: "locked"; event: EventRow; inv: InvitationRow }
  | { kind: "open"; event: EventRow; inv: InvitationRow };

export async function resolveLink(db: Db, token: string) {
  if (!token || token.length > 100) return null;
  const link = await db.get<{ token: string; invitation_id: string; active: number }>("SELECT * FROM invitation_links WHERE token = ?", token);
  if (!link || link.active !== 1) return null;
  const inv = await getInvitation(db, link.invitation_id);
  if (!inv) return null;
  const event = (await getEvent(db, inv.event_id))!;
  return { inv, event };
}

/** Memeriksa apakah rahasia sesi browser cocok dengan sesi aktif undangan. */
export async function sessionMatches(db: Db, inv: InvitationRow, secret: string | undefined) {
  if (!secret || !inv.active_session_id) return false;
  const s = await db.get<{ id: string }>("SELECT id FROM guest_sessions WHERE secret_hash = ? AND revoked_at IS NULL", sha256(secret));
  return !!s && s.id === inv.active_session_id;
}

export async function guestView(db: Db, token: string, secret: string | undefined, now = new Date()): Promise<GuestView> {
  const r = await resolveLink(db, token);
  if (!r) return { kind: "invalid" };
  const { inv, event } = r;
  if (eventStatus(event.active_until, now) === "kedaluwarsa") return { kind: "expired", event };
  if (!inv.active_session_id) return { kind: "cover", event, inv };
  if (await sessionMatches(db, inv, secret)) return { kind: "open", event, inv };
  return { kind: "locked", event, inv };
}

/**
 * Aktivasi atomik: hanya berhasil bila belum ada sesi aktif.
 * Mengembalikan rahasia sesi baru (untuk cookie), "same" bila browser ini sudah pemegang akses, atau status gagal.
 */
export async function activate(db: Database, token: string, existingSecret: string | undefined, now = new Date()): Promise<
  | { ok: true; secret: string | null; invitationId: string }
  | { ok: false; reason: "invalid" | "expired" | "locked" }
> {
  return db.tx(async (t) => {
    const r = await resolveLink(t, token);
    if (!r) return { ok: false as const, reason: "invalid" as const };
    if (eventStatus(r.event.active_until, now) === "kedaluwarsa") return { ok: false as const, reason: "expired" as const };
    if (await sessionMatches(t, r.inv, existingSecret)) return { ok: true as const, secret: null, invitationId: r.inv.id };
    const sid = newId();
    const secret = randomToken(32);
    await t.run("INSERT INTO guest_sessions (id, invitation_id, secret_hash) VALUES (?, ?, ?)", sid, r.inv.id, sha256(secret));
    const upd = await t.run(
      "UPDATE invitations SET active_session_id = ?, activated_at = ? WHERE id = ? AND active_session_id IS NULL",
      sid, nowIso(), r.inv.id,
    );
    if (upd.changes !== 1) {
      await t.run("UPDATE guest_sessions SET revoked_at = ? WHERE id = ?", nowIso(), sid);
      return { ok: false as const, reason: "locked" as const };
    }
    return { ok: true as const, secret, invitationId: r.inv.id };
  });
}

export async function submitRsvp(db: Database, token: string, secret: string | undefined, choice: "hadir" | "tidak", now = new Date()): Promise<
  | { ok: true; rsvp: "hadir" | "tidak"; already: boolean }
  | { ok: false; reason: "invalid" | "expired" | "locked" }
> {
  return db.tx(async (t) => {
    const r = await resolveLink(t, token);
    if (!r) return { ok: false as const, reason: "invalid" as const };
    if (eventStatus(r.event.active_until, now) === "kedaluwarsa") return { ok: false as const, reason: "expired" as const };
    if (!(await sessionMatches(t, r.inv, secret))) return { ok: false as const, reason: "locked" as const };
    const upd = await t.run("UPDATE invitations SET rsvp = ?, rsvp_at = ?, rsvp_source = 'tamu' WHERE id = ? AND rsvp = 'belum'", choice, nowIso(), r.inv.id);
    if (upd.changes === 0) {
      const cur = (await getInvitation(t, r.inv.id))!;
      return { ok: true as const, rsvp: cur.rsvp as "hadir" | "tidak", already: true };
    }
    return { ok: true as const, rsvp: choice, already: false };
  });
}

export async function requestHelp(db: Db, token: string) {
  const r = await resolveLink(db, token);
  if (!r) return null;
  await db.run("UPDATE invitations SET help_requested_at = ? WHERE id = ?", nowIso(), r.inv.id);
  return r;
}

/** Apakah salah satu rahasia sesi tamu yang dimiliki browser membuka undangan pada acara ini? */
export async function guestSecretsAllowEvent(db: Db, eventId: string, secrets: string[]) {
  for (const s of secrets) {
    const row = await db.get<{ event_id: string }>(
      `SELECT i.event_id FROM guest_sessions g JOIN invitations i ON i.id = g.invitation_id
       WHERE g.secret_hash = ? AND g.revoked_at IS NULL AND i.active_session_id = g.id`,
      sha256(s),
    );
    if (row?.event_id === eventId) return true;
  }
  return false;
}

export function guestSalutation(inv: Pick<InvitationRow, "recipient_name" | "pax" | "custom_salutation">, locale: Locale = "id") {
  return salutation(inv.recipient_name, inv.pax, inv.custom_salutation, locale);
}

// ---------- Bahasa ----------
export async function setUserLocale(db: Db, userId: string, locale: string) {
  if (!isLocale(locale)) throw new AppError("Bahasa tidak dikenal.", "Unknown language.");
  await db.run("UPDATE users SET locale = ? WHERE id = ?", locale, userId);
}
export async function setInvitationLocale(db: Db, eventId: string, locale: string) {
  if (!isLocale(locale)) throw new AppError("Bahasa tidak dikenal.", "Unknown language.");
  await db.run("UPDATE events SET invitation_locale = ?, updated_at = ? WHERE id = ?", locale, nowIso(), eventId);
}

// ---------- Konten tambahan, musik, ucapan ----------
export async function saveExtras(db: Db, eventId: string, extras: Extras) {
  await db.run("UPDATE events SET extras = ?, updated_at = ? WHERE id = ?", JSON.stringify(extras), nowIso(), eventId);
}

export async function setMusic(db: Db, eventId: string, mode: "default" | "none" | "custom", path?: string | null) {
  if (mode === "custom") {
    await db.run(
      "UPDATE events SET music_mode = 'custom', music_path = ?, music_version = music_version + 1, updated_at = ? WHERE id = ?",
      path ?? null, nowIso(), eventId,
    );
  } else {
    await db.run("UPDATE events SET music_mode = ?, updated_at = ? WHERE id = ?", mode, nowIso(), eventId);
  }
}

export type Wish = { id: string; name: string; message: string; hidden: number; created_at: string };
export const MAX_WISHES_PER_GUEST = 3;

export async function listWishes(db: Db, eventId: string, includeHidden = false) {
  return db.all<Wish>(
    `SELECT id, name, message, hidden, created_at FROM wishes WHERE event_id = ? ${includeHidden ? "" : "AND hidden = 0"} ORDER BY created_at DESC LIMIT 200`,
    eventId,
  );
}

/** Ucapan hanya dari browser tamu yang sedang memegang akses undangan. */
export async function addWish(db: Database, token: string, secret: string | undefined, message: string) {
  const text = message.trim().replace(/\s+\n/g, "\n").slice(0, 500);
  if (text.length < 2) throw new AppError("Tulis ucapan terlebih dahulu.", "Please write a message first.");
  const r = await resolveLink(db, token);
  if (!r) throw new AppError("Link undangan ini sudah tidak berlaku.", "This invitation link is no longer valid.");
  if (eventStatus(r.event.active_until) === "kedaluwarsa") throw new AppError("Masa aktif undangan telah berakhir.", "This invitation has expired.");
  if (!(await sessionMatches(db, r.inv, secret))) throw new AppError("Akses browser ini telah dicabut.", "Access for this browser has been revoked.");
  if (!parseExtras(r.event.extras).wishesEnabled) throw new AppError("Kolom ucapan dinonaktifkan.", "Wishes are turned off.");
  return db.tx(async (t) => {
    const n = (await t.get<{ n: number }>("SELECT COUNT(*) AS n FROM wishes WHERE invitation_id = ?", r.inv.id))!.n;
    if (n >= MAX_WISHES_PER_GUEST) {
      throw new AppError(`Maksimal ${MAX_WISHES_PER_GUEST} ucapan per undangan.`, `At most ${MAX_WISHES_PER_GUEST} messages per invitation.`);
    }
    const id = newId();
    await t.run(
      "INSERT INTO wishes (id, event_id, invitation_id, name, message, created_at) VALUES (?, ?, ?, ?, ?, ?)",
      id, r.event.id, r.inv.id, guestSalutation(r.inv, r.event.invitation_locale), text, nowIso(),
    );
    return id;
  });
}

export async function setWishHidden(db: Db, eventId: string, wishId: string, hidden: boolean) {
  await db.run("UPDATE wishes SET hidden = ? WHERE id = ? AND event_id = ?", hidden ? 1 : 0, wishId, eventId);
}
export async function deleteWish(db: Db, eventId: string, wishId: string) {
  await db.run("DELETE FROM wishes WHERE id = ? AND event_id = ?", wishId, eventId);
}
