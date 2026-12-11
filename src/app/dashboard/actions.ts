"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { getDb } from "@/lib/db";
import { authorizeInvitation, requireClient, requireClientEvent } from "@/lib/auth";
import {
  AppError,
  addGuests,
  deleteGuest,
  eventsOfOwner,
  replaceLink,
  resetAccess,
  saveFocus,
  setRsvpManual,
  setSent,
  updateEventDetails,
  updateGuest,
  type GuestInput,
  type RowError,
} from "@/lib/services";
import { saveCoverPhoto } from "@/lib/photos";
import { validateMapsUrl } from "@/lib/maps";
import { normalizeWhatsapp, TIMEZONES } from "@/lib/format";

export type ActionState = null | { ok?: string; error?: string; fieldErrors?: Record<string, string> };

const msg = (e: unknown, fallback: string) => (e instanceof AppError ? e.message : fallback);

export async function selectEventAction(fd: FormData) {
  const user = await requireClient();
  const id = String(fd.get("eventId"));
  if ((await eventsOfOwner(await getDb(), user.id)).some((e) => e.id === id)) {
    (await cookies()).set("acara", id, { httpOnly: true, sameSite: "lax", path: "/dashboard", secure: process.env.NODE_ENV === "production" });
  }
  revalidatePath("/dashboard", "layout");
}

// Event ID tidak pernah diambil dari formulir: selalu acara milik client yang sedang login.
export async function saveEventAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const { event } = await requireClientEvent();
  const s = (k: string) => String(fd.get(k) ?? "").trim();
  const fieldErrors: Record<string, string> = {};
  if (!s("brideName")) fieldErrors.brideName = "Nama mempelai wajib diisi.";
  if (!s("groomName")) fieldErrors.groomName = "Nama mempelai wajib diisi.";
  if (s("brideName").length > 80 || s("groomName").length > 80) fieldErrors.brideName = "Nama maksimal 80 karakter.";
  if (s("greeting").length > 400) fieldErrors.greeting = "Kalimat undangan maksimal 400 karakter.";
  const date = s("eventDate");
  const time = s("eventTime");
  if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) fieldErrors.eventDate = "Tanggal tidak valid.";
  if (time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) fieldErrors.eventTime = "Jam tidak valid.";
  const tz = s("timezone") || "Asia/Jakarta";
  if (!TIMEZONES.some((t) => t.value === tz)) fieldErrors.timezone = "Zona waktu tidak dikenal.";
  if (s("address").length > 500) fieldErrors.address = "Alamat maksimal 500 karakter.";
  const maps = validateMapsUrl(s("mapsUrl"));
  if (!maps.ok) fieldErrors.mapsUrl = maps.error;
  const waRaw = s("helpWhatsapp");
  const wa = waRaw ? normalizeWhatsapp(waRaw) : "";
  if (waRaw && !wa) fieldErrors.helpWhatsapp = "Nomor WhatsApp tidak valid. Contoh: 0812 3456 7890.";
  const lat = s("lat") ? Number(s("lat")) : null;
  const lng = s("lng") ? Number(s("lng")) : null;
  const coordsOk = lat === null || lng === null ? lat === lng : Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
  if (!coordsOk) fieldErrors.mapsUrl = "Titik peta tidak valid.";
  if (Object.keys(fieldErrors).length) return { error: "Periksa kembali isian yang ditandai.", fieldErrors };

  try {
    await updateEventDetails(await getDb(), event.id, {
      brideName: s("brideName"),
      groomName: s("groomName"),
      greeting: s("greeting"),
      eventDate: date,
      eventTime: time,
      timezone: tz,
      venueName: s("venueName").slice(0, 150),
      address: s("address"),
      mapsUrl: maps.ok ? maps.url : "",
      lat,
      lng,
      helpWhatsapp: wa || "",
    });
  } catch (e) {
    return { error: msg(e, "Gagal menyimpan. Coba lagi.") };
  }
  revalidatePath("/dashboard", "layout");
  return { ok: "Perubahan tersimpan. Semua undangan tamu langsung memakai data terbaru." };
}

export async function uploadPhotoAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const { event } = await requireClientEvent();
  const file = fd.get("photo");
  if (!(file instanceof File) || file.size === 0) return { error: "Pilih file foto terlebih dahulu." };
  try {
    await saveCoverPhoto(await getDb(), event.id, Buffer.from(await file.arrayBuffer()), file.type);
  } catch (e) {
    return { error: msg(e, "Foto gagal diproses. Foto sebelumnya tetap dipakai.") };
  }
  revalidatePath("/dashboard", "layout");
  return { ok: "Foto tersimpan. Atur titik fokus agar wajah tetap terlihat di semua ukuran layar." };
}

export async function saveFocusAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const { event } = await requireClientEvent();
  const x = Number(fd.get("x"));
  const y = Number(fd.get("y"));
  if (![x, y].every((n) => Number.isFinite(n) && n >= 0 && n <= 100)) return { error: "Titik fokus tidak valid." };
  await saveFocus(await getDb(), event.id, x, y);
  revalidatePath("/dashboard", "layout");
  return { ok: "Titik fokus tersimpan." };
}

export type AddGuestsState = null | { ok?: string; error?: string; rowErrors?: RowError[] };

export async function addGuestsAction(rows: GuestInput[]): Promise<AddGuestsState> {
  const { event } = await requireClientEvent();
  if (!Array.isArray(rows)) return { error: "Data tidak valid." };
  const clean = rows.map((r) => ({ name: String(r?.name ?? ""), pax: Number(r?.pax) }));
  try {
    const res = await addGuests(await getDb(), event.id, clean);
    if (!res.ok) return { error: "Ada baris yang perlu diperbaiki. Belum ada tamu yang disimpan.", rowErrors: res.rowErrors };
    revalidatePath("/dashboard/tamu");
    return { ok: `${res.ids.length} tamu berhasil ditambahkan.` };
  } catch (e) {
    return { error: msg(e, "Gagal menyimpan. Tidak ada tamu yang ditambahkan, silakan coba lagi.") };
  }
}

/** Satu pintu untuk tindakan per tamu. Kepemilikan dicek dari undangan → acara → pemilik. */
export async function guestAction(
  invId: string,
  op: "sent" | "unsent" | "rsvp" | "reset" | "replace" | "edit" | "delete",
  payload?: { rsvp?: string; name?: string; pax?: number; salutation?: string },
): Promise<{ ok?: string; error?: string }> {
  try {
    const { user } = await authorizeInvitation(invId);
    if (user.role !== "client") return { error: "Tindakan ini khusus client." };
    const db = await getDb();
    let ok = "Tersimpan.";
    switch (op) {
      case "sent":
        await setSent(db, invId, true);
        ok = "Ditandai sudah dikirim.";
        break;
      case "unsent":
        await setSent(db, invId, false);
        ok = "Ditandai belum dikirim.";
        break;
      case "rsvp": {
        const v = payload?.rsvp;
        if (v !== "belum" && v !== "hadir" && v !== "tidak") return { error: "Pilihan RSVP tidak valid." };
        await setRsvpManual(db, invId, v);
        ok = "RSVP diperbarui.";
        break;
      }
      case "reset":
        await resetAccess(db, invId);
        ok = "Akses direset. Link tetap sama; browser berikutnya yang menekan “Buka Undangan” akan mendapat akses.";
        break;
      case "replace":
        await replaceLink(db, invId);
        ok = "Link baru dibuat. Link lama tidak berlaku lagi. Kirim ulang link baru ke tamu.";
        break;
      case "edit":
        await updateGuest(db, invId, { name: payload?.name ?? "", pax: Number(payload?.pax), customSalutation: payload?.salutation ?? "" });
        ok = "Data tamu diperbarui.";
        break;
      case "delete":
        await deleteGuest(db, invId);
        ok = "Tamu dihapus dan kuota dikembalikan.";
        break;
    }
    revalidatePath("/dashboard/tamu");
    return { ok };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Tindakan gagal. Coba lagi." };
  }
}
