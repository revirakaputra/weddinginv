import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "./db";
import { createAuthSession, eventsOfOwner, getEvent, getInvitation, userFromSessionToken, type EventRow, type User } from "./services";

const SID = "sid";
const secure = process.env.NODE_ENV === "production";

export async function currentUser(): Promise<User | null> {
  const c = await cookies();
  return userFromSessionToken(await getDb(), c.get(SID)?.value);
}

export async function startSession(userId: string) {
  const token = await createAuthSession(await getDb(), userId);
  const c = await cookies();
  c.set(SID, token, { httpOnly: true, secure, sameSite: "lax", path: "/", maxAge: 30 * 86400 });
}

export async function sessionToken() {
  return (await cookies()).get(SID)?.value;
}

export async function clearSessionCookie() {
  (await cookies()).delete(SID);
}

export async function requireAdmin(): Promise<User> {
  const u = await currentUser();
  if (!u) redirect("/masuk?ke=/admin");
  if (u.role !== "admin") redirect("/dashboard");
  return u;
}

export async function requireClient(): Promise<User> {
  const u = await currentUser();
  if (!u) redirect("/masuk?ke=/dashboard");
  if (u.role !== "client") redirect("/admin");
  return u;
}

/** Acara milik client yang sedang login. Event ID dari browser hanya dipakai sebagai pilihan, selalu dicek kepemilikannya. */
export async function requireClientEvent(): Promise<{ user: User; event: EventRow; events: EventRow[] }> {
  const user = await requireClient();
  const events = await eventsOfOwner(await getDb(), user.id);
  if (events.length === 0) redirect("/dashboard/kosong");
  const requestedId = (await cookies()).get("acara")?.value;
  const event = (requestedId && events.find((e) => e.id === requestedId)) || events[0];
  return { user, event, events };
}

/** Untuk server actions: pastikan event milik user (atau user admin). Melempar error bila tidak. */
export async function authorizeEvent(eventId: string): Promise<{ user: User; event: EventRow }> {
  const user = await currentUser();
  if (!user) throw new Error("Sesi berakhir. Silakan masuk kembali.");
  const event = await getEvent(await getDb(), String(eventId));
  if (!event) throw new Error("Acara tidak ditemukan.");
  if (user.role !== "admin" && event.owner_user_id !== user.id) throw new Error("Anda tidak memiliki akses ke acara ini.");
  return { user, event };
}

export async function authorizeInvitation(invId: string) {
  const inv = await getInvitation(await getDb(), String(invId));
  if (!inv) throw new Error("Tamu tidak ditemukan.");
  const { user, event } = await authorizeEvent(inv.event_id);
  return { user, event, inv };
}

// ----- Cookie sesi tamu: satu cookie per undangan agar tidak saling menimpa -----
export const guestCookieName = (invitationId: string) => `inv_${invitationId.replace(/-/g, "")}`;

export async function guestSecret(invitationId: string) {
  return (await cookies()).get(guestCookieName(invitationId))?.value;
}

export async function setGuestSecret(invitationId: string, secret: string) {
  (await cookies()).set(guestCookieName(invitationId), secret, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: 400 * 86400,
  });
}

export async function allGuestSecrets() {
  return (await cookies())
    .getAll()
    .filter((c) => c.name.startsWith("inv_"))
    .map((c) => c.value);
}

/** Bahasa dashboard user yang sedang login (default Indonesia). */
export async function currentLocale(): Promise<"id" | "en"> {
  return (await currentUser())?.locale ?? "id";
}
