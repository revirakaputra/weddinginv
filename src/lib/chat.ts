// Chat pembeli ↔ penjual di dalam situs. Hanya untuk acara dengan paket yang mengizinkan chat (packages.allows_chat).
// Tidak ada email: penjual melihat pesan baru lewat kotak masuk dan notifikasi di halaman penjual.
import type { Db } from "./db";
import { AppError, getEvent, getPackage, type EventRow } from "./services";
import { newId } from "./util";

export type ChatSender = "client" | "admin";
export type ChatMessage = { id: string; sender: ChatSender; body: string; created_at: string };
export const MAX_CHAT_LENGTH = 2000;

export async function chatAllowed(db: Db, event: Pick<EventRow, "package_code">) {
  return !!(await getPackage(db, event.package_code))?.allows_chat;
}

/** Pesan satu acara, urut dari yang lama. `after` (waktu ISO) hanya mengambil pesan yang lebih baru. */
export async function listMessages(db: Db, eventId: string, after?: string) {
  return after
    ? db.all<ChatMessage>("SELECT id, sender, body, created_at FROM chat_messages WHERE event_id = ? AND created_at > ? ORDER BY created_at, id", eventId, after)
    : db.all<ChatMessage>("SELECT id, sender, body, created_at FROM chat_messages WHERE event_id = ? ORDER BY created_at, id LIMIT 500", eventId);
}

export async function sendMessage(db: Db, eventId: string, sender: ChatSender, text: string) {
  const body = text.trim();
  if (!body) throw new AppError("Pesan masih kosong.", "The message is empty.");
  if (body.length > MAX_CHAT_LENGTH) throw new AppError(`Pesan maksimal ${MAX_CHAT_LENGTH} karakter.`, `Messages can be at most ${MAX_CHAT_LENGTH} characters.`);
  const event = await getEvent(db, eventId);
  if (!event) throw new AppError("Acara tidak ditemukan.", "Event not found.");
  if (sender === "client" && !(await chatAllowed(db, event))) {
    throw new AppError("Chat dengan penjual tersedia di Paket Potret.", "Chat with the seller is available in the Portrait package.");
  }
  const id = newId();
  const created = new Date().toISOString();
  await db.run(
    "INSERT INTO chat_messages (id, event_id, sender, body, created_at, read_by_admin, read_by_client) VALUES (?, ?, ?, ?, ?, ?, ?)",
    id, eventId, sender, body, created, sender === "admin" ? 1 : 0, sender === "client" ? 1 : 0,
  );
  return { id, sender, body, created_at: created } satisfies ChatMessage;
}

/** Tandai pesan dari pihak lain sebagai sudah dibaca. */
export async function markRead(db: Db, eventId: string, reader: ChatSender) {
  if (reader === "admin") await db.run("UPDATE chat_messages SET read_by_admin = 1 WHERE event_id = ? AND sender = 'client' AND read_by_admin = 0", eventId);
  else await db.run("UPDATE chat_messages SET read_by_client = 1 WHERE event_id = ? AND sender = 'admin' AND read_by_client = 0", eventId);
}

export type InboxRow = { event_id: string; couple_label: string; client_email: string; last_body: string; last_sender: ChatSender; last_at: string; unread: number };

/** Kotak masuk penjual: satu baris per acara yang punya pesan, terbaru di atas. */
export async function sellerInbox(db: Db) {
  return db.all<InboxRow>(
    `SELECT e.id AS event_id, e.couple_label, u.email AS client_email,
       (SELECT body FROM chat_messages m WHERE m.event_id = e.id ORDER BY created_at DESC, id DESC LIMIT 1) AS last_body,
       (SELECT sender FROM chat_messages m WHERE m.event_id = e.id ORDER BY created_at DESC, id DESC LIMIT 1) AS last_sender,
       (SELECT MAX(created_at) FROM chat_messages m WHERE m.event_id = e.id) AS last_at,
       (SELECT COUNT(*) FROM chat_messages m WHERE m.event_id = e.id AND m.sender = 'client' AND m.read_by_admin = 0) AS unread
     FROM events e JOIN users u ON u.id = e.owner_user_id
     WHERE EXISTS (SELECT 1 FROM chat_messages m WHERE m.event_id = e.id)
     ORDER BY last_at DESC`,
  );
}

/** Untuk notifikasi penjual: jumlah pesan belum dibaca dan pesan pembeli terbaru yang belum dibaca. */
export async function sellerUnread(db: Db) {
  const total = (await db.get<{ n: number }>("SELECT COUNT(*) AS n FROM chat_messages WHERE sender = 'client' AND read_by_admin = 0"))!.n;
  const latest = await db.get<{ id: string; event_id: string; couple_label: string; body: string }>(
    `SELECT m.id, m.event_id, e.couple_label, m.body FROM chat_messages m JOIN events e ON e.id = m.event_id
     WHERE m.sender = 'client' AND m.read_by_admin = 0 ORDER BY m.created_at DESC, m.id DESC LIMIT 1`,
  );
  return { total, latest: latest ?? null };
}
export async function buyerUnread(db: Db, eventId: string) {
  const latest = await db.get<{ id: string; body: string; total: number }>(
    `SELECT id, body, COUNT(*) OVER () AS total FROM chat_messages
     WHERE event_id = ? AND sender = 'admin' AND read_by_client = 0
     ORDER BY created_at DESC, id DESC LIMIT 1`, eventId,
  );
  return latest ?? { id: null, body: "", total: 0 };
}
