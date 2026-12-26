// Galeri foto dan video prewedding untuk tema foto-penuh (Sinema Kita dan tema sejenis).
// Semua batas dicek di server. Hanya pemilik acara atau penjual yang boleh menambah/menghapus (dicek di pemanggil
// lewat authorizeEvent / requireClientEvent), dan hanya paket yang mengizinkan foto.
import type { Database, Db } from "./db";
import { AppError, getEvent, getPackage, type EventRow } from "./services";
import { deleteObject, putObject } from "./storage";
import { preparePhoto } from "./photos";
import { nowIso, randomToken } from "./util";

export const MAX_GALLERY = 7;
export const MAX_VIDEO_BYTES = 40 * 1024 * 1024;
/** Tema yang memakai galeri foto latar dan video prewedding. Tambahkan tema foto-penuh baru di sini. */
export const GALLERY_THEMES = ["sinema-kita", "kabut-pagi", "sepucuk-putih", "sepucuk-hitam", "sepucuk-maroon", "sepucuk-midnight", "sepucuk-pink", "sepucuk-cokelat", "jalan-berdua"] as const;
export const isGalleryTheme = (theme: string) => (GALLERY_THEMES as readonly string[]).includes(theme);

export type GalleryRow = { id: string; event_id: string; path: string; focus_x: number; focus_y: number; sort_order: number };
export type GalleryPhoto = { id: string; url: string; focusX: number; focusY: number };

/** Galeri dan video hanya untuk tema foto-penuh (lihat GALLERY_THEMES) di paket yang mengizinkan foto. */
export async function assertGalleryAllowed(db: Db, ev: EventRow | undefined | null): Promise<EventRow> {
  if (!ev) throw new AppError("Acara tidak ditemukan.", "Event not found.");
  if (!isGalleryTheme(ev.theme)) throw new AppError("Galeri foto dan video hanya untuk tema foto penuh seperti Sinema Kita.", "The photo gallery and video are only for full-photo themes such as Sinema Kita.");
  if (!(await getPackage(db, ev.package_code))?.allows_photo) {
    throw new AppError("Paket Biasa tidak mendukung unggah foto dan video. Hubungi penjual untuk beralih ke Paket Premium.", "The Basic package does not support photo or video uploads. Contact the seller to switch to the Premium package.");
  }
  return ev;
}

export async function listGallery(db: Db, eventId: string) {
  return db.all<GalleryRow>("SELECT * FROM event_gallery WHERE event_id = ? ORDER BY sort_order, created_at", eventId);
}

export const galleryUrl = (row: Pick<GalleryRow, "event_id" | "id">) => `/api/galeri/${row.event_id}/${row.id}`;

export async function galleryPhotos(db: Db, eventId: string): Promise<GalleryPhoto[]> {
  return (await listGallery(db, eventId)).map((r) => ({ id: r.id, url: galleryUrl(r), focusX: r.focus_x, focusY: r.focus_y }));
}

export async function addGalleryPhoto(db: Db, eventId: string, buf: Buffer, declaredType: string) {
  await assertGalleryAllowed(db, await getEvent(db, eventId));
  const current = await listGallery(db, eventId);
  if (current.length >= MAX_GALLERY) throw new AppError(`Galeri sudah berisi ${MAX_GALLERY} foto. Hapus satu dulu.`, `The gallery already has ${MAX_GALLERY} photos. Remove one first.`);
  const out = await preparePhoto(buf, declaredType);
  const id = randomToken(9);
  const key = `${eventId}/galeri-${randomToken(12)}.webp`;
  await putObject(key, out, "image/webp");
  try {
    const next = current.reduce((m, r) => Math.max(m, r.sort_order), -1) + 1;
    // Batas 7 dicek lagi di dalam satu pernyataan agar unggahan bersamaan tidak melewatinya.
    const saved = await db.run(
      `INSERT INTO event_gallery (id, event_id, path, sort_order, created_at)
       SELECT ?, ?, ?, ?, ? WHERE (SELECT COUNT(*) FROM event_gallery WHERE event_id = ?) < ?`,
      id, eventId, key, next, nowIso(), eventId, MAX_GALLERY,
    );
    if (!saved.changes) throw new AppError(`Galeri sudah berisi ${MAX_GALLERY} foto. Hapus satu dulu.`, `The gallery already has ${MAX_GALLERY} photos. Remove one first.`);
  } catch (e) {
    await deleteObject(key).catch(() => {});
    throw e;
  }
  return id;
}

export async function removeGalleryPhoto(db: Db, eventId: string, photoId: string) {
  const row = await db.get<GalleryRow>("SELECT * FROM event_gallery WHERE id = ? AND event_id = ?", photoId, eventId);
  if (!row) throw new AppError("Foto tidak ditemukan.", "Photo not found.");
  await db.run("DELETE FROM event_gallery WHERE id = ? AND event_id = ?", photoId, eventId);
  await deleteObject(row.path).catch(() => {});
}

export async function setGalleryFocus(db: Db, eventId: string, photoId: string, x: number, y: number) {
  const fx = Math.round(Math.min(100, Math.max(0, x))), fy = Math.round(Math.min(100, Math.max(0, y)));
  if (!Number.isFinite(fx) || !Number.isFinite(fy)) throw new AppError("Titik fokus tidak valid.", "Invalid focus point.");
  const r = await db.run("UPDATE event_gallery SET focus_x = ?, focus_y = ? WHERE id = ? AND event_id = ?", fx, fy, photoId, eventId);
  if (!r.changes) throw new AppError("Foto tidak ditemukan.", "Photo not found.");
}

/** Geser foto satu langkah ke depan (-1) atau ke belakang (+1). Urutan menentukan bagian mana memakai foto mana. */
export async function moveGalleryPhoto(db: Database, eventId: string, photoId: string, dir: -1 | 1) {
  const rows = await listGallery(db, eventId);
  const i = rows.findIndex((r) => r.id === photoId);
  if (i < 0) throw new AppError("Foto tidak ditemukan.", "Photo not found.");
  const j = i + dir;
  if (j < 0 || j >= rows.length) return;
  [rows[i], rows[j]] = [rows[j], rows[i]];
  await db.tx(async (t) => {
    for (let k = 0; k < rows.length; k++) await t.run("UPDATE event_gallery SET sort_order = ? WHERE id = ? AND event_id = ?", k, rows[k].id, eventId);
  });
}

// ---------- Video prewedding ----------

/** Ambil ID video dari link YouTube (watch, youtu.be, shorts, embed, live). Null bila bukan link YouTube. */
export function youtubeId(raw: string): string | null {
  let u: URL;
  try { u = new URL(raw.trim()); } catch { return null; }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  const host = u.hostname.replace(/^www\.|^m\.|^music\./, "");
  let id: string | null = null;
  if (host === "youtu.be") id = u.pathname.slice(1).split("/")[0];
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    if (u.pathname === "/watch") id = u.searchParams.get("v");
    else {
      const m = /^\/(shorts|embed|live|v)\/([^/?#]+)/.exec(u.pathname);
      if (m) id = m[2];
    }
  }
  return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
}

export async function setVideoYoutube(db: Db, eventId: string, link: string) {
  const ev = await assertGalleryAllowed(db, await getEvent(db, eventId));
  const id = link.trim() ? youtubeId(link) : null;
  if (link.trim() && !id) throw new AppError("Link YouTube tidak dikenali. Salin link dari tombol Bagikan di YouTube.", "That YouTube link wasn't recognised. Copy the link from YouTube's Share button.");
  await db.run("UPDATE events SET video_youtube = ?, updated_at = ? WHERE id = ?", id, nowIso(), ev.id);
}

const VIDEO_TYPES: Record<string, string> = { "video/mp4": "video/mp4", "video/quicktime": "video/quicktime", "video/webm": "video/webm" };

/** MP4/MOV dikenali dari kotak "ftyp" di awal file, WebM dari tanda EBML. */
export function sniffVideo(b: Uint8Array): string | null {
  if (b.length < 12) return null;
  if (b[4] === 0x66 && b[5] === 0x74 && b[6] === 0x79 && b[7] === 0x70) {
    const brand = String.fromCharCode(b[8], b[9], b[10], b[11]);
    return brand === "qt  " ? "video/quicktime" : "video/mp4";
  }
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return "video/webm";
  return null;
}

export async function saveVideoFile(db: Db, eventId: string, body: Uint8Array, declaredType: string) {
  const ev = await assertGalleryAllowed(db, await getEvent(db, eventId));
  if (body.length === 0) throw new AppError("Pilih file video terlebih dahulu.", "Choose a video file first.");
  if (body.length > MAX_VIDEO_BYTES) throw new AppError("Ukuran video maksimal 40 MB.", "The video must be 40 MB or smaller.");
  const kind = sniffVideo(body);
  if (!kind || (declaredType !== "" && !VIDEO_TYPES[declaredType.split(";")[0].trim()])) throw new AppError("Format video harus MP4, MOV, atau WebM.", "The video must be MP4, MOV, or WebM.");
  const ext = kind === "video/webm" ? "webm" : kind === "video/quicktime" ? "mov" : "mp4";
  const key = `${eventId}/video-${randomToken(12)}.${ext}`;
  await putObject(key, Buffer.from(body.buffer, body.byteOffset, body.byteLength), kind);
  const old = ev.video_path;
  try {
    await db.run("UPDATE events SET video_path = ?, video_type = ?, video_version = video_version + 1, updated_at = ? WHERE id = ?", key, kind, nowIso(), eventId);
  } catch (e) {
    await deleteObject(key).catch(() => {});
    throw e;
  }
  if (old) await deleteObject(old).catch(() => {});
}

export async function removeVideoFile(db: Db, eventId: string) {
  const ev = await getEvent(db, eventId);
  if (!ev?.video_path) return;
  await db.run("UPDATE events SET video_path = NULL, video_type = NULL, video_version = video_version + 1, updated_at = ? WHERE id = ?", nowIso(), eventId);
  await deleteObject(ev.video_path).catch(() => {});
}

export type InvitationVideo = { kind: "file"; url: string; type: string } | { kind: "youtube"; id: string } | null;

export function invitationVideo(ev: Pick<EventRow, "id" | "video_path" | "video_type" | "video_version" | "video_youtube">): InvitationVideo {
  if (ev.video_path) return { kind: "file", url: `/api/video/${ev.id}?v=${ev.video_version}`, type: ev.video_type || "video/mp4" };
  if (ev.video_youtube) return { kind: "youtube", id: ev.video_youtube };
  return null;
}
