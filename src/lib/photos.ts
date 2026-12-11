import sharp from "sharp";
import type { Db } from "./db";
import { AppError, getEvent, getPackage } from "./services";
import { deleteObject, putObject, readObject } from "./storage";
import { nowIso, randomToken } from "./util";

export const MAX_PHOTO_BYTES = 8 * 1024 * 1024;
const ALLOWED = new Set(["jpeg", "png", "webp"]);

/** Simpan foto sampul. Paket dicek di server. Foto lama baru dihapus setelah foto baru tersimpan. */
export async function saveCoverPhoto(db: Db, eventId: string, buf: Buffer, declaredType: string) {
  const ev = await getEvent(db, eventId);
  if (!ev) throw new AppError("Acara tidak ditemukan.");
  const pkg = await getPackage(db, ev.package_code);
  if (!pkg?.allows_photo) throw new AppError("Paket Klasik tidak mendukung unggah foto. Hubungi penjual untuk beralih ke Paket Potret.");
  if (buf.length === 0) throw new AppError("Pilih file foto terlebih dahulu.");
  if (buf.length > MAX_PHOTO_BYTES) throw new AppError("Ukuran foto maksimal 8 MB.");
  if (!/^image\/(jpeg|png|webp)$/.test(declaredType)) throw new AppError("Format foto harus JPG, PNG, atau WebP.");

  let meta: sharp.Metadata;
  try {
    meta = await sharp(buf).metadata();
  } catch {
    throw new AppError("File tidak dapat dibaca sebagai gambar.");
  }
  if (!meta.format || !ALLOWED.has(meta.format)) throw new AppError("Format foto harus JPG, PNG, atau WebP.");
  if ((meta.width ?? 0) < 400 || (meta.height ?? 0) < 400) throw new AppError("Resolusi foto terlalu kecil (minimal 400×400 piksel).");

  const out = await sharp(buf).rotate().resize({ width: 1800, height: 1800, fit: "inside", withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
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

export const readPhoto = readObject;
