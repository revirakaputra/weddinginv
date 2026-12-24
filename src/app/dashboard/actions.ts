"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { getDb } from "@/lib/db";
import { authorizeEvent, authorizeInvitation, requireClient, requireClientEvent } from "@/lib/auth";
import {
  AppError,
  addGuests,
  deleteGuest,
  eventsOfOwner,
  replaceLink,
  resetAccess,
  saveFocus,
  saveExtras,
  setMusic,
  setWishHidden,
  deleteWish,
  setInvitationLocale,
  setRsvpManual,
  setUserLocale,
  setSent,
  updateEventDetails,
  updateGuest,
  type GuestInput,
  type RowError,
} from "@/lib/services";
import { isPortraitRole, MAX_PHOTO_BYTES, saveCoverPhoto, savePortraitPhoto } from "@/lib/photos";
import { validateMapsUrl } from "@/lib/maps";
import { isLocale, normalizeWhatsapp, TIMEZONES, type Locale } from "@/lib/format";
import { dashT } from "@/lib/i18n/dash";
import { DASH_EXTRA } from "@/lib/i18n/dashExtra";
import { parseExtras, validLivestream } from "@/lib/extras";
import { saveCustomMusic } from "@/lib/music";
import { addGalleryPhoto, moveGalleryPhoto, removeGalleryPhoto, removeVideoFile, setGalleryFocus, setVideoYoutube } from "@/lib/gallery";

export type ActionState = null | { ok?: string; error?: string; fieldErrors?: Record<string, string> };

const msg = (e: unknown, fallback: string, l: Locale) => (e instanceof AppError ? e.text(l) : fallback);
const loc = (u: { locale: Locale | null }): Locale => u.locale ?? "id";

export async function setDashLocaleAction(locale: Locale) {
  const user = await requireClient();
  if (!isLocale(locale)) return;
  await setUserLocale(await getDb(), user.id, locale);
  revalidatePath("/dashboard", "layout");
}

export async function setInvitationLocaleAction(locale: Locale): Promise<{ ok?: string; error?: string }> {
  const { user, event } = await requireClientEvent();
  const t = dashT(loc(user));
  try {
    await setInvitationLocale(await getDb(), event.id, locale);
  } catch (e) {
    return { error: msg(e, t.msg.saveFailed, loc(user)) };
  }
  revalidatePath("/dashboard", "layout");
  return { ok: t.invLang.saved };
}

// Tema undangan tidak bisa diganti client: terkunci pada desain yang dibeli (lihat checkout di lib/store.ts).
// Tidak ada server action untuk mengganti tema, sehingga permintaan langsung pun tidak bisa mengubahnya.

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
  const { user, event } = await requireClientEvent();
  const t = dashT(loc(user));
  const s = (k: string) => String(fd.get(k) ?? "").trim();
  const fieldErrors: Record<string, string> = {};
  if (!s("brideName")) fieldErrors.brideName = t.msg.nameRequired;
  if (!s("groomName")) fieldErrors.groomName = t.msg.nameRequired;
  if (s("brideName").length > 80 || s("groomName").length > 80) fieldErrors.brideName = t.msg.nameMax;
  if (s("greeting").length > 400) fieldErrors.greeting = t.msg.greetingMax;
  const date = s("eventDate");
  const time = s("eventTime");
  if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) fieldErrors.eventDate = t.msg.dateInvalid;
  if (time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) fieldErrors.eventTime = t.msg.timeInvalid;
  const tz = s("timezone") || "Asia/Jakarta";
  if (!TIMEZONES.some((t) => t.value === tz)) fieldErrors.timezone = t.msg.tzUnknown;
  if (s("address").length > 500) fieldErrors.address = t.msg.addressMax;
  const maps = validateMapsUrl(s("mapsUrl"));
  if (!maps.ok) fieldErrors.mapsUrl = t.maps[maps.code];
  const waRaw = s("helpWhatsapp");
  const wa = waRaw ? normalizeWhatsapp(waRaw) : "";
  if (waRaw && !wa) fieldErrors.helpWhatsapp = t.msg.waInvalid;
  const lat = s("lat") ? Number(s("lat")) : null;
  const lng = s("lng") ? Number(s("lng")) : null;
  const coordsOk = lat === null || lng === null ? lat === lng : Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
  if (!coordsOk) fieldErrors.mapsUrl = t.msg.pinInvalid;
  if (Object.keys(fieldErrors).length) return { error: t.msg.fieldsInvalid, fieldErrors };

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
    return { error: msg(e, t.msg.saveFailed, loc(user)) };
  }
  revalidatePath("/dashboard", "layout");
  return { ok: t.msg.saved };
}

export async function uploadPhotoAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const { user, event } = await requireClientEvent();
  const t = dashT(loc(user));
  const file = fd.get("photo");
  if (!(file instanceof File) || file.size === 0) return { error: t.msg.choosePhoto };
  try {
    await saveCoverPhoto(await getDb(), event.id, Buffer.from(await file.arrayBuffer()), file.type);
  } catch (e) {
    return { error: msg(e, t.msg.photoFailed, loc(user)) };
  }
  revalidatePath("/dashboard", "layout");
  return { ok: t.msg.photoSaved };
}

export async function uploadPortraitAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const { user, event } = await requireClientEvent();
  const locale = loc(user);
  const t = dashT(locale);
  const role = fd.get("role");
  const file = fd.get("photo");
  if (!isPortraitRole(role)) return { error: t.msg.badData };
  if (!(file instanceof File) || !file.size) return { error: t.msg.choosePhoto };
  if (file.size > MAX_PHOTO_BYTES) return { error: t.photo.tooBig };
  try {
    await savePortraitPhoto(await getDb(), event.id, role, Buffer.from(await file.arrayBuffer()), file.type);
  } catch (e) {
    return { error: msg(e, t.msg.photoFailed, locale) };
  }
  revalidatePath("/dashboard", "layout");
  return { ok: locale === "en" ? "Portrait saved." : "Foto mempelai tersimpan." };
}

export async function saveFocusAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const { user, event } = await requireClientEvent();
  const t = dashT(loc(user));
  const x = Number(fd.get("x"));
  const y = Number(fd.get("y"));
  if (![x, y].every((n) => Number.isFinite(n) && n >= 0 && n <= 100)) return { error: t.msg.focusInvalid };
  await saveFocus(await getDb(), event.id, x, y);
  revalidatePath("/dashboard", "layout");
  return { ok: t.msg.focusSaved };
}

export type AddGuestsState = null | { ok?: string; error?: string; rowErrors?: RowError[] };

export async function addGuestsAction(rows: GuestInput[]): Promise<AddGuestsState> {
  const { user, event } = await requireClientEvent();
  const t = dashT(loc(user));
  if (!Array.isArray(rows)) return { error: t.msg.badData };
  const clean = rows.map((r) => ({ name: String(r?.name ?? ""), pax: Number(r?.pax) }));
  try {
    const res = await addGuests(await getDb(), event.id, clean);
    if (!res.ok) return { error: t.msg.rowsInvalid, rowErrors: res.rowErrors };
    revalidatePath("/dashboard/tamu");
    return { ok: t.msg.guestsAdded(res.ids.length) };
  } catch (e) {
    return { error: msg(e, t.msg.guestsFailed, loc(user)) };
  }
}

/** Satu pintu untuk tindakan per tamu. Kepemilikan dicek dari undangan → acara → pemilik. */
export async function guestAction(
  invId: string,
  op: "sent" | "unsent" | "rsvp" | "reset" | "replace" | "edit" | "delete",
  payload?: { rsvp?: string; name?: string; pax?: number; salutation?: string },
): Promise<{ ok?: string; error?: string }> {
  let l: Locale = "id";
  try {
    const { user } = await authorizeInvitation(invId);
    l = loc(user);
    const t = dashT(l);
    if (user.role !== "client") return { error: t.msg.clientOnly };
    const db = await getDb();
    let ok = t.msg.savedShort;
    switch (op) {
      case "sent":
        await setSent(db, invId, true);
        ok = t.msg.markedSent;
        break;
      case "unsent":
        await setSent(db, invId, false);
        ok = t.msg.markedUnsent;
        break;
      case "rsvp": {
        const v = payload?.rsvp;
        if (v !== "belum" && v !== "hadir" && v !== "tidak") return { error: t.msg.rsvpInvalid };
        await setRsvpManual(db, invId, v);
        ok = t.msg.rsvpUpdated;
        break;
      }
      case "reset":
        await resetAccess(db, invId);
        ok = t.msg.resetDone;
        break;
      case "replace":
        await replaceLink(db, invId);
        ok = t.msg.replaceDone;
        break;
      case "edit":
        await updateGuest(db, invId, { name: payload?.name ?? "", pax: Number(payload?.pax), customSalutation: payload?.salutation ?? "" });
        ok = t.msg.guestUpdated;
        break;
      case "delete":
        await deleteGuest(db, invId);
        ok = t.msg.guestDeleted;
        break;
    }
    revalidatePath("/dashboard/tamu");
    return { ok };
  } catch (e) {
    if (e instanceof AppError) return { error: e.text(l) };
    return { error: e instanceof Error ? e.message : dashT(l).msg.actionFailed };
  }
}

// ---------- Konten tambahan, musik, ucapan ----------
export async function saveExtrasAction(raw: unknown): Promise<{ ok?: string; error?: string }> {
  const { user, event } = await requireClientEvent();
  const l = loc(user);
  const t = DASH_EXTRA[l];
  const extras = parseExtras(raw);
  if (!validLivestream(extras.livestreamUrl)) return { error: t.liveBad };
  if (extras.akad.enabled && extras.akad.mapsUrl) {
    const m = validateMapsUrl(extras.akad.mapsUrl);
    if (!m.ok) return { error: dashT(l).maps[m.code] };
    extras.akad.mapsUrl = m.url;
  }
  const r = raw as { akad?: { date?: string } } | null;
  if (extras.akad.enabled && r?.akad?.date && !extras.akad.date) return { error: t.akadDateBad };
  try {
    await saveExtras(await getDb(), event.id, extras);
  } catch (e) {
    return { error: msg(e, t.failed, l) };
  }
  revalidatePath("/dashboard", "layout");
  return { ok: t.saved };
}

export async function setMusicModeAction(mode: "default" | "none" | "custom"): Promise<{ ok?: string; error?: string }> {
  const { user, event } = await requireClientEvent();
  const t = DASH_EXTRA[loc(user)];
  if (mode !== "default" && mode !== "none" && mode !== "custom") return { error: t.failed };
  if (mode === "custom" && !event.music_path) return { error: t.noCustomYet };
  await setMusic(await getDb(), event.id, mode, event.music_path);
  revalidatePath("/dashboard", "layout");
  return { ok: t.musicSaved };
}

export async function uploadMusicAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const { user, event } = await requireClientEvent();
  const l = loc(user);
  const t = DASH_EXTRA[l];
  const file = fd.get("music");
  if (!(file instanceof File) || file.size === 0) return { error: t.chooseMp3 };
  try {
    await saveCustomMusic(await getDb(), event.id, Buffer.from(await file.arrayBuffer()));
  } catch (e) {
    return { error: msg(e, t.failed, l) };
  }
  revalidatePath("/dashboard", "layout");
  return { ok: t.musicUploaded };
}

export async function wishModAction(wishId: string, op: "hide" | "show" | "delete") {
  const { event } = await requireClientEvent();
  const db = await getDb();
  if (op === "delete") await deleteWish(db, event.id, String(wishId));
  else await setWishHidden(db, event.id, String(wishId), op === "hide");
  revalidatePath("/dashboard/tamu");
}

// ---------- Galeri foto & video Sinema Kita (pemilik acara atau penjual) ----------

type MediaResult = { ok?: string; error?: string };
const mediaLocale = (u: { locale: Locale | null }) => loc(u);
function refreshMedia(eventId: string) {
  revalidatePath("/dashboard", "layout");
  revalidatePath(`/admin/pesanan/${eventId}`);
}

export async function uploadGalleryAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const eventId = String(fd.get("eventId") ?? "");
  let l: Locale = "id";
  try {
    const { user } = await authorizeEvent(eventId);
    l = mediaLocale(user);
    const file = fd.get("photo");
    if (!(file instanceof File) || file.size === 0) return { error: dashT(l).msg.choosePhoto };
    if (file.size > MAX_PHOTO_BYTES) return { error: dashT(l).photo.tooBig };
    await addGalleryPhoto(await getDb(), eventId, Buffer.from(await file.arrayBuffer()), file.type);
  } catch (e) {
    return { error: e instanceof AppError ? e.text(l) : e instanceof Error ? e.message : dashT(l).msg.photoFailed };
  }
  refreshMedia(eventId);
  return { ok: l === "en" ? "Photo added." : "Foto ditambahkan." };
}

export async function galleryPhotoAction(eventId: string, photoId: string, op: "delete" | "up" | "down" | { x: number; y: number }): Promise<MediaResult> {
  let l: Locale = "id";
  try {
    const { user } = await authorizeEvent(eventId);
    l = mediaLocale(user);
    const db = await getDb();
    if (op === "delete") await removeGalleryPhoto(db, eventId, String(photoId));
    else if (op === "up" || op === "down") await moveGalleryPhoto(db, eventId, String(photoId), op === "up" ? -1 : 1);
    else if (typeof op === "object" && op) await setGalleryFocus(db, eventId, String(photoId), Number(op.x), Number(op.y));
    else return { error: dashT(l).msg.badData };
  } catch (e) {
    return { error: e instanceof AppError ? e.text(l) : e instanceof Error ? e.message : dashT(l).msg.saveFailed };
  }
  refreshMedia(eventId);
  return { ok: l === "en" ? "Saved." : "Tersimpan." };
}

export async function videoAction(eventId: string, op: { youtube: string } | "remove-file"): Promise<MediaResult> {
  let l: Locale = "id";
  try {
    const { user } = await authorizeEvent(eventId);
    l = mediaLocale(user);
    const db = await getDb();
    if (op === "remove-file") await removeVideoFile(db, eventId);
    else if (typeof op === "object" && op && typeof op.youtube === "string" && op.youtube.length <= 300) await setVideoYoutube(db, eventId, op.youtube);
    else return { error: dashT(l).msg.badData };
  } catch (e) {
    return { error: e instanceof AppError ? e.text(l) : e instanceof Error ? e.message : dashT(l).msg.saveFailed };
  }
  refreshMedia(eventId);
  return { ok: l === "en" ? "Saved." : "Tersimpan." };
}
