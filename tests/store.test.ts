import { afterEach, beforeEach, describe, expect, it } from "vitest";
import os from "os";
import path from "path";
import fs from "fs";
import { createHash } from "crypto";
import { openDb, type Database } from "@/lib/db";
import { getEvent, getUserByEmail } from "@/lib/services";
import { applyPercent, checkDiscount, createCheckout, fulfillCheckout, getCheckout, getPromo, resetClientAccess, saveDiscount, savePromo, DEFAULT_PROMO } from "@/lib/store";
import { outcomeOf, verifySignature } from "@/lib/midtrans";

let db: Database;
let dir: string;
const cwd = process.cwd();

beforeEach(async () => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "toko-"));
  db = await openDb("file:" + path.join(dir, "t.db").replace(/\\/g, "/"));
  process.chdir(dir); // outbox email (tanpa RESEND_API_KEY) ditulis ke folder sementara
});
afterEach(() => {
  process.chdir(cwd);
  db.close();
  try {
    fs.rmSync(dir, { recursive: true, force: true });
  } catch {
    // Windows kadang masih mengunci file sesaat.
  }
});

const input = (over: Partial<Parameters<typeof createCheckout>[1]> = {}) => ({
  email: "Beli@Contoh.test", name: "Sari", coupleLabel: "Sari & Bayu", eventDate: "2099-03-20",
  packageCode: "potret", design: "burgundy", locale: "en", ...over,
});

describe("toko", () => {
  it("kode diskon: berlaku, kedaluwarsa, habis", async () => {
    await saveDiscount(db, { code: " diskon60 ", percent: 60, maxUses: 1, expiresOn: null });
    expect(await checkDiscount(db, "DISKON60")).toEqual({ ok: true, code: "DISKON60", percent: 60 });
    await saveDiscount(db, { code: "LAMA", percent: 10, maxUses: null, expiresOn: "2020-01-01" });
    expect(await checkDiscount(db, "lama")).toEqual({ ok: false, reason: "expired" });
    expect(await checkDiscount(db, "TIDAKADA")).toEqual({ ok: false, reason: "unknown" });
    expect(applyPercent(49000, 60)).toEqual({ discount: 29400, amount: 19600 });
  });

  it.each(["burgundy", "tirai-beludru", "taman-pegunungan"])("checkout %s membuat client + acara sekali saja, memakai kuota kode", async (design) => {
    await saveDiscount(db, { code: "DISKON60", percent: 60, maxUses: 1, expiresOn: null });
    const co = await createCheckout(db, input({ design, discountCode: "diskon60" }));
    expect(co.amount_idr).toBe(19600);
    const a = await fulfillCheckout(db, co.id, "qris");
    const b = await fulfillCheckout(db, co.id, "qris"); // webhook + halaman selesai
    expect(a?.status).toBe("paid");
    expect(b?.event_id).toBe(a?.event_id);
    const ev = (await getEvent(db, a!.event_id!))!;
    expect(ev.theme).toBe(design);
    expect(ev.invitation_locale).toBe("en");
    expect(ev.payment_status).toBe("lunas");
    expect((await db.all("SELECT id FROM events")).length).toBe(1);
    expect((await getUserByEmail(db, "beli@contoh.test"))?.role).toBe("client");
    expect((await getCheckout(db, co.id))?.email_sent_at).toBeTruthy();
    // Kuota kode habis setelah satu pemakaian
    expect(await checkDiscount(db, "DISKON60")).toEqual({ ok: false, reason: "used_up" });
    await expect(createCheckout(db, input({ discountCode: "DISKON60" }))).rejects.toThrow();
  });

  it("menolak tanggal lewat dan email tidak valid", async () => {
    await expect(createCheckout(db, input({ eventDate: "2001-01-01" }))).rejects.toThrow();
    await expect(createCheckout(db, input({ email: "bukan-email" }))).rejects.toThrow();
  });

  it("promo disimpan & dibersihkan", async () => {
    expect(await getPromo(db)).toEqual(DEFAULT_PROMO);
    const p = await savePromo(db, { ...DEFAULT_PROMO, enabled: true, code: " hemat 50 " });
    expect(p.code).toBe("HEMAT50");
    expect((await getPromo(db)).enabled).toBe(true);
  });

  it("tanda tangan & status Midtrans", () => {
    process.env.MIDTRANS_SERVER_KEY = "SB-uji";
    const n = { order_id: "UND-1", status_code: "200", gross_amount: "19600.00" };
    const sig = createHash("sha512").update(n.order_id + n.status_code + n.gross_amount + "SB-uji").digest("hex");
    expect(verifySignature({ ...n, signature_key: sig })).toBe(true);
    expect(verifySignature({ ...n, signature_key: "palsu" })).toBe(false);
    expect(outcomeOf({ transaction_status: "settlement" })).toBe("paid");
    expect(outcomeOf({ transaction_status: "capture", fraud_status: "challenge" })).toBe("pending");
    expect(outcomeOf({ transaction_status: "expire" })).toBe("expired");
    delete process.env.MIDTRANS_SERVER_KEY;
  });
  it("reset akun client menghapus kata sandi dan sesi, tidak untuk penjual", async () => {
    const co = await createCheckout(db, input({}));
    await fulfillCheckout(db, co.id, "qris");
    const u = (await getUserByEmail(db, "beli@contoh.test"))!;
    await db.run("UPDATE users SET password_hash = 'x' WHERE id = ?", u.id);
    expect(await resetClientAccess(db, co.id)).toEqual({ ok: true });
    expect((await getUserByEmail(db, "beli@contoh.test"))?.password_hash).toBeNull();
    await db.run("UPDATE users SET role = 'admin' WHERE id = ?", u.id);
    expect(await resetClientAccess(db, co.id)).toEqual({ ok: false, error: "not_client" });
  });
});
