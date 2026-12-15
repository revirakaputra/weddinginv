import sharp from "sharp";
import type { Database, Db } from "./db";
import { AppError, getEvent, getPackage } from "./services";
import { deleteObject, putObject, readObject } from "./storage";
import { nowIso, randomToken } from "./util";

export const MAX_PHOTO_BYTES = 8 * 1024 * 1024;
const ALLOWED = new Set(["jpeg", "png", "webp"]);

/** Simpan foto sampul. Paket dicek di server. Foto lama baru dihapus setelah foto baru tersimpan. */
export async function saveCoverPhoto(db: Db, eventId: string, buf: Buffer, declaredType: string) {
  const ev = await getEvent(db, eventId);
  if (!ev) throw new AppError("Acara tidak ditemukan.", "Event not found.");
  const pkg = await getPackage(db, ev.package_code);
  if (!pkg?.allows_photo) throw new AppError("Paket Klasik tidak mendukung unggah foto. Hubungi penjual untuk beralih ke Paket Potret.", "The Classic package does not support photo uploads. Contact the seller to switch to the Portrait package.");
  const out = await preparePhoto(buf, declaredType);
  const key = `${eventId}/${randomToken(12)}.webp`;
  await putObject(key, out, "image/webp");

  const old = ev.photo_path;
  try {
    await db.run(
      "UPDATE events SET photo_path = ?, photo_version = photo_version + 1, photo_focus_x = 50, photo_focus_y = 35, updated_at = ? WHERE id = ?",
      key,
      nowIso(),
      eventId,
    );
  } catch (e) {
    await deleteObject(key);
    throw e;
  }
  if (old) await deleteObject(old);
  return { bytes: out.length };
}

async function preparePhoto(buf: Buffer, declaredType: string) {
  if (buf.length === 0) throw new AppError("Pilih file foto terlebih dahulu.", "Choose a photo file first.");
  if (buf.length > MAX_PHOTO_BYTES) throw new AppError("Ukuran foto maksimal 8 MB.", "The photo must be 8 MB or smaller.");
  if (!/^image\/(jpeg|png|webp)$/.test(declaredType)) throw new AppError("Format foto harus JPG, PNG, atau WebP.", "The photo must be JPG, PNG, or WebP.");

  let meta: sharp.Metadata;
  try {
    meta = await sharp(buf).metadata();
  } catch {
    throw new AppError("File tidak dapat dibaca sebagai gambar.", "The file could not be read as an image.");
  }
  if (!meta.format || !ALLOWED.has(meta.format)) throw new AppError("Format foto harus JPG, PNG, atau WebP.", "The photo must be JPG, PNG, or WebP.");
  if ((meta.width ?? 0) < 400 || (meta.height ?? 0) < 400) throw new AppError("Resolusi foto terlalu kecil (minimal 400×400 piksel).", "The photo resolution is too small (minimum 400×400 pixels).");

  return sharp(buf).rotate().resize({ width: 1800, height: 1800, fit: "inside", withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
}

export type PortraitRole = "bride" | "groom";
export const isPortraitRole = (value: unknown): value is PortraitRole => value === "bride" || value === "groom";

type PortraitRow = { role: PortraitRole; path: string; version: number };

export async function portraitUrls(db: Db, eventId: string) {
  const urls: Record<PortraitRole, string | null> = { bride: null, groom: null };
  const rows = await db.all<PortraitRow>("SELECT role, version FROM event_portraits WHERE event_id = ?", eventId);
  for (const row of rows) {
    urls[row.role] = `/api/foto/${eventId}?potret=${row.role}&v=${row.version}`;
  }
  return urls;
}

export async function portraitPath(db: Db, eventId: string, role: PortraitRole) {
  const row = await db.get<Pick<PortraitRow, "path">>("SELECT path FROM event_portraits WHERE event_id = ? AND role = ?", eventId, role);
  return row?.path;
}

export async function savePortraitPhoto(db: Database, eventId: string, role: PortraitRole, buf: Buffer, declaredType: string) {
  const ev = await getEvent(db, eventId);
  if (!ev || ev.theme !== "minangkabau" || !(await getPackage(db, ev.package_code))?.allows_photo) {
    throw new AppError("Foto mempelai tersedia untuk tema Adat Minangkabau di Paket Potret.", "Individual photos are available for Minangkabau Heritage in the Portrait package.");
  }
  const out = await preparePhoto(buf, declaredType);
  const key = `${eventId}/${randomToken(12)}.webp`;
  await putObject(key, out, "image/webp");

  let old: string | undefined;
  try {
    old = await db.tx(async (transaction) => {
      const current = await portraitPath(transaction, eventId, role);
      const saved = await transaction.run(
        `INSERT INTO event_portraits (event_id, role, path)
         SELECT e.id, ?, ? FROM events e JOIN packages p ON p.code = e.package_code
         WHERE e.id = ? AND e.theme = 'minangkabau' AND p.allows_photo = 1
         ON CONFLICT (event_id, role) DO UPDATE SET path = excluded.path, version = event_portraits.version + 1`,
        role, key, eventId,
      );
      if (!saved.changes) throw new AppError("Acara tidak lagi mendukung foto mempelai.", "This event no longer supports individual photos.");
      return current;
    });
  } catch (error) {
    await deleteObject(key).catch(() => {});
    throw error;
  }
  if (old) await deleteObject(old).catch((error) => console.error("Gagal membersihkan foto mempelai lama", error));
}

export const readPhoto = readObject;
