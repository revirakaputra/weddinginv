// Siapa boleh melihat foto galeri / video acara: penjual, pemilik acara, atau browser tamu dengan sesi aktif.
import type { Db } from "./db";
import { allGuestSecrets, currentUser } from "./auth";
import { getPackage, guestSecretsAllowEvent, type EventRow } from "./services";

export async function canViewEventMedia(db: Db, event: EventRow) {
  const user = await currentUser();
  if (user && (user.role === "admin" || user.id === event.owner_user_id)) return true;
  const pkg = await getPackage(db, event.package_code);
  return !!pkg?.allows_photo && await guestSecretsAllowEvent(db, event.id, await allGuestSecrets());
}

export async function canEditEventMedia(event: EventRow) {
  const user = await currentUser();
  return !!user && (user.role === "admin" || user.id === event.owner_user_id);
}

export const imageHeaders = { "Content-Type": "image/webp", "Cache-Control": "private, max-age=3600", "X-Content-Type-Options": "nosniff" };
