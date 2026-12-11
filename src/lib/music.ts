// Musik latar per acara: lagu bawaan, tanpa musik, atau MP3 unggahan client.
import type { Db } from "./db";
import { AppError, getEvent, setMusic } from "./services";
import { deleteObject, putObject } from "./storage";

export const MAX_MUSIC_BYTES = 8 * 1024 * 1024;
export const DEFAULT_MUSIC_URL = "/audio/default.mp3";

/** MP3 dikenali dari tanda ID3 atau frame sync MPEG di awal file. */
function looksLikeMp3(b: Buffer) {
  if (b.length < 4) return false;
  if (b[0] === 0x49 && b[1] === 0x44 && b[2] === 0x33) return true; // "ID3"
  return b[0] === 0xff && (b[1] & 0xe0) === 0xe0;
}

export async function saveCustomMusic(db: Db, eventId: string, buf: Buffer) {
  const ev = await getEvent(db, eventId);
  if (!ev) throw new AppError("Acara tidak ditemukan.", "Event not found.");
  if (buf.length === 0) throw new AppError("Pilih file MP3 terlebih dahulu.", "Choose an MP3 file first.");
  if (buf.length > MAX_MUSIC_BYTES) throw new AppError("Ukuran lagu maksimal 8 MB.", "The song must be 8 MB or smaller.");
  if (!looksLikeMp3(buf)) throw new AppError("File harus berformat MP3.", "The file must be an MP3.");
  const key = `music/${eventId}-${ev.music_version + 1}.mp3`;
  await putObject(key, buf, "audio/mpeg");
  await setMusic(db, eventId, "custom", key);
  if (ev.music_path && ev.music_path !== key) await deleteObject(ev.music_path);
}

/** URL musik untuk halaman tamu/pratinjau, atau null bila tanpa musik. */
export function musicUrl(ev: { id: string; music_mode: string; music_path: string | null; music_version: number }) {
  if (ev.music_mode === "none") return null;
  if (ev.music_mode === "custom" && ev.music_path) return `/api/musik/${ev.id}?v=${ev.music_version}`;
  return DEFAULT_MUSIC_URL;
}
