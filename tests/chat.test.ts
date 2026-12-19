import { afterEach, beforeEach, expect, it } from "vitest";
import { createClient } from "@libsql/client";
import { Database, migrate } from "@/lib/db";
import { createOrder } from "@/lib/services";
import { buyerUnread, chatAllowed, listMessages, markRead, sellerInbox, sellerUnread, sendMessage } from "@/lib/chat";

let db: Database;
beforeEach(async () => {
  db = new Database(createClient({ url: ":memory:" }));
  await migrate(db);
});
afterEach(() => db.close());

const order = (pkg: string, key: string) => createOrder(db, {
  coupleLabel: "Ayu & Bima", clientEmail: `${key}@contoh.test`, packageCode: pkg, linkQuota: 10, eventDate: "2027-05-01", idempotencyKey: key,
});

it("lets Portrait clients and the seller chat, with unread counts for the seller", async () => {
  const { eventId } = await order("potret", "potret-1");
  expect(await chatAllowed(db, { package_code: "potret" })).toBe(true);
  expect(await chatAllowed(db, { package_code: "klasik" })).toBe(false);

  const first = await sendMessage(db, eventId, "client", "  Halo, bisa ganti lagu?  ");
  expect(first.body).toBe("Halo, bisa ganti lagu?");
  await sendMessage(db, eventId, "client", "Terima kasih");
  expect((await sellerUnread(db)).total).toBe(2);
  expect((await sellerUnread(db)).latest).toMatchObject({ event_id: eventId, body: "Terima kasih" });
  expect((await sellerInbox(db))[0]).toMatchObject({ event_id: eventId, unread: 2, last_sender: "client" });

  await markRead(db, eventId, "admin");
  await sendMessage(db, eventId, "admin", "Bisa, silakan unggah di menu Musik.");
  expect((await sellerUnread(db)).total).toBe(0);
  const all = await listMessages(db, eventId);
  expect(all.map((m) => m.sender)).toEqual(["client", "client", "admin"]);
  expect(await listMessages(db, eventId, all[1].created_at)).toHaveLength(1);
});

it("refuses client messages on packages without chat and empty or too long messages", async () => {
  const { eventId } = await order("klasik", "klasik-1");
  await expect(sendMessage(db, eventId, "client", "Halo")).rejects.toThrow(/Potret/);
  await expect(sendMessage(db, eventId, "admin", "   ")).rejects.toThrow();
  await expect(sendMessage(db, eventId, "admin", "x".repeat(2001))).rejects.toThrow();
});

it("keeps only seller replies unread across buyer notification polls until opened", async () => {
  const { eventId } = await order("potret", "buyer-alert");
  await sendMessage(db, eventId, "client", "Halo");
  expect((await buyerUnread(db, eventId)).total).toBe(0);
  const reply = await sendMessage(db, eventId, "admin", "Hai");
  expect(await buyerUnread(db, eventId)).toEqual({ total: 1, id: reply.id, body: "Hai" });
  await sendMessage(db, eventId, "admin", "Ada pertanyaan?");
  expect((await buyerUnread(db, eventId)).total).toBe(2);
  await markRead(db, eventId, "client");
  expect((await buyerUnread(db, eventId)).total).toBe(0);
});
