import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { openDb, type Database } from "@/lib/db";
import {
  activate,
  deleteGuest,
  monthlyUsage,
  addGuests,
  createOrder,
  guestView,
  listGuests,
  replaceLink,
  resetAccess,
  setRsvpManual,
  setSent,
  submitRsvp,
  updateOrderConfig,
  usedLinks,
  AppError,
  getEvent,
  setInvitationLocale,
  setUserLocale,
  getUserByEmail,
  addWish,
  listWishes,
  saveExtras,
  themeOptions,
} from "@/lib/services";
import { salutation, normalizeWhatsapp, formatRupiah, formatTanggal } from "@/lib/format";
import { routeUrl, validateMapsUrl } from "@/lib/maps";
import { countdownTarget, parseExtras, validLivestream } from "@/lib/extras";
import { saveCoverPhoto } from "@/lib/photos";
import sharp from "sharp";
import os from "os";
import path from "path";

import fs from "fs";

let db: Database;
let dir: string;
let eventId: string;

function order(pkg: "klasik" | "potret" = "potret", quota = 10, key = "k1", email = "rani@contoh.test") {
  return createOrder(db, { coupleLabel: "Rani & Arga", clientEmail: email, packageCode: pkg, linkQuota: quota, eventDate: "2099-02-14", idempotencyKey: key });
}

// Setiap test memakai file database baru (libSQL lokal), sama seperti aplikasi berjalan.
beforeEach(async () => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "undangan-db-"));
  db = await openDb("file:" + path.join(dir, "t.db").replace(/\\/g, "/"));
  eventId = (await order()).eventId;
});
afterEach(() => {
  db.close();
  try {
    fs.rmSync(dir, { recursive: true, force: true });
  } catch {
    // Windows kadang masih mengunci file sesaat; folder sementara dibersihkan sistem.
  }
});

describe("sapaan & format", () => {
  it("mengikuti aturan jumlah orang", () => {
    expect(salutation("Amar Maulana", 1)).toBe("Amar Maulana");
    expect(salutation("Amar Maulana", 2)).toBe("Amar Maulana & Pendamping");
    expect(salutation("Amar Maulana", 4)).toBe("Amar Maulana & Keluarga");
    expect(salutation("Amar Maulana", 2, "Amar & Nabila")).toBe("Amar & Nabila");
  });
  it("format Indonesia", () => {
    expect(formatRupiah(29000)).toBe("Rp29.000");
    expect(formatTanggal("2027-02-14")).toBe("Minggu, 14 Februari 2027");
    expect(normalizeWhatsapp("0812-3456-7890")).toBe("6281234567890");
    expect(normalizeWhatsapp("abc")).toBeNull();
  });
});

describe("tautan Google Maps", () => {
  it("menerima link resmi dan menolak host lain", () => {
    expect(validateMapsUrl("https://maps.app.goo.gl/AbCdEf123").ok).toBe(true);
    expect(validateMapsUrl("https://www.google.com/maps/place/Monas/@-6.17,106.82,17z").ok).toBe(true);
    expect(validateMapsUrl("https://goo.gl/maps/xyz").ok).toBe(true);
    expect(validateMapsUrl("http://maps.app.goo.gl/x").ok).toBe(false);
    expect(validateMapsUrl("https://maps.app.goo.gl.evil.com/x").ok).toBe(false);
    expect(validateMapsUrl("https://evil.com/maps.app.goo.gl").ok).toBe(false);
    expect(validateMapsUrl("https://www.google.com/search?q=x").ok).toBe(false);
    expect(validateMapsUrl("javascript:alert(1)").ok).toBe(false);
  });
  it("rute memakai koordinat yang dipilih", () => {
    expect(routeUrl({ lat: -6.1, lng: 106.8, maps_url: "https://maps.app.goo.gl/x", venue_name: "", address: "" })).toContain("destination=-6.1,106.8");
  });
});

describe("pesanan & kuota", async () => {
  it("idempoten saat tombol ditekan dua kali", async () => {
    const again = await order("potret", 10, "k1");
    expect(again.duplicate).toBe(true);
    expect(again.eventId).toBe(eventId);
    expect((await db.get<{ n: number }>("SELECT COUNT(*) n FROM events"))!.n).toBe(1);
  });
  it("batch tamu atomik dan dibatasi kuota", async () => {
    const small = (await order("klasik", 3, "k2", "b@contoh.test")).eventId;
    await expect(addGuests(db, small, [{ name: "A", pax: 1 }, { name: "B", pax: 2 }, { name: "C", pax: 4 }, { name: "D", pax: 1 }])).rejects.toThrow(/Sisa kuota/);
    expect(await usedLinks(db, small)).toBe(0);
    const bad = await addGuests(db, small, [{ name: "", pax: 1 }, { name: "B", pax: 0 }]);
    expect(bad.ok).toBe(false);
    expect(await usedLinks(db, small)).toBe(0);
    await addGuests(db, small, [{ name: "A", pax: 1 }, { name: "B", pax: 2 }, { name: "C", pax: 4 }]);
    expect(await usedLinks(db, small)).toBe(3);
    // Trigger database juga menolak insert langsung di luar aplikasi
    await expect(db.run("INSERT INTO invitations (id, event_id, recipient_name, pax) VALUES ('x', ?, 'Z', 1)", small)).rejects.toThrow(/QUOTA_EXCEEDED/);
  });
  it("kuota bisa dinaikkan, tidak bisa di bawah pemakaian", async () => {
    const e = (await order("klasik", 2, "k3", "c@contoh.test")).eventId;
    await addGuests(db, e, [{ name: "A", pax: 1 }, { name: "B", pax: 1 }]);
    await expect(addGuests(db, e, [{ name: "C", pax: 1 }])).rejects.toThrow();
    await updateOrderConfig(db, e, { packageCode: "klasik", linkQuota: 5, activeUntil: "2099-03-16", paymentStatus: "lunas" });
    await addGuests(db, e, [{ name: "C", pax: 1 }]);
    await expect(updateOrderConfig(db, e, { packageCode: "klasik", linkQuota: 2, activeUntil: "2099-03-16", paymentStatus: "lunas" })).rejects.toThrow(/minimal 3/);
  });
});

describe("penguncian browser", async () => {
  it("GET tidak mengaktifkan; hanya satu browser yang menang", async () => {
    await addGuests(db, eventId, [{ name: "Amar Maulana", pax: 2 }]);
    const [g] = await listGuests(db, eventId);
    expect((await guestView(db, g.token, undefined)).kind).toBe("cover");
    expect((await guestView(db, g.token, undefined)).kind).toBe("cover");
    const a = await activate(db, g.token, undefined);
    const b = await activate(db, g.token, undefined);
    expect(a.ok).toBe(true);
    expect(b).toEqual({ ok: false, reason: "locked" });
    const secretA = a.ok ? a.secret! : "";
    expect((await guestView(db, g.token, secretA)).kind).toBe("open");
    expect((await guestView(db, g.token, "tebakan")).kind).toBe("locked");
    expect(await activate(db, g.token, secretA)).toMatchObject({ ok: true, secret: null });
  });

  it("reset: browser lama kehilangan akses dan tidak bisa RSVP; RSVP tetap", async () => {
    await addGuests(db, eventId, [{ name: "Amar", pax: 2 }]);
    const [g] = await listGuests(db, eventId);
    const a = await activate(db, g.token, undefined);
    const sa = a.ok ? a.secret! : "";
    expect(await submitRsvp(db, g.token, sa, "hadir")).toMatchObject({ ok: true, rsvp: "hadir" });
    expect(await submitRsvp(db, g.token, sa, "tidak")).toMatchObject({ ok: true, rsvp: "hadir", already: true });
    await resetAccess(db, g.id);
    const b = await activate(db, g.token, "lain");
    expect(b.ok).toBe(true);
    expect((await guestView(db, g.token, sa)).kind).toBe("locked");
    expect(await submitRsvp(db, g.token, sa, "tidak")).toEqual({ ok: false, reason: "locked" });
    expect((await listGuests(db, eventId))[0].rsvp).toBe("hadir");
    expect((await listGuests(db, eventId))[0].token).toBe(g.token);
  });

  it("ganti link mematikan URL lama tanpa menambah kuota", async () => {
    await addGuests(db, eventId, [{ name: "Amar", pax: 2 }]);
    const [g] = await listGuests(db, eventId);
    await setSent(db, g.id, true);
    await setRsvpManual(db, g.id, "tidak");
    const used = await usedLinks(db, eventId);
    const newToken = await replaceLink(db, g.id);
    expect((await guestView(db, g.token, undefined)).kind).toBe("invalid");
    expect((await guestView(db, newToken, undefined)).kind).toBe("cover");
    expect(await usedLinks(db, eventId)).toBe(used);
    const after = (await listGuests(db, eventId))[0];
    expect([after.recipient_name, after.pax, after.rsvp, !!after.sent_at]).toEqual(["Amar", 2, "tidak", true]);
  });

  it("kedaluwarsa menghentikan aktivasi dan RSVP", async () => {
    await addGuests(db, eventId, [{ name: "Amar", pax: 1 }]);
    const [g] = await listGuests(db, eventId);
    const a = await activate(db, g.token, undefined);
    await db.run("UPDATE events SET active_until = '2000-01-01' WHERE id = ?", eventId);
    expect((await guestView(db, g.token, a.ok ? a.secret! : "")).kind).toBe("expired");
    expect(await submitRsvp(db, g.token, a.ok ? a.secret! : "", "hadir")).toEqual({ ok: false, reason: "expired" });
    expect(await activate(db, g.token, undefined)).toEqual({ ok: false, reason: "expired" });
  });
});

describe("foto", async () => {
  it("ditolak pada Klasik, diterima pada Potret", async () => {
    process.env.UPLOAD_DIR = path.join(os.tmpdir(), `undangan-test-${Date.now()}`);
    const png = await sharp({ create: { width: 800, height: 1000, channels: 3, background: "#c6a45f" } }).png().toBuffer();
    const klasik = (await order("klasik", 10, "k9", "k@contoh.test")).eventId;
    await expect(saveCoverPhoto(db, klasik, png, "image/png")).rejects.toThrow(/Klasik/);
    await saveCoverPhoto(db, eventId, png, "image/png");
    const ev = (await db.get<{ photo_path: string }>("SELECT photo_path FROM events WHERE id = ?", eventId))!;
    expect(ev.photo_path).toMatch(/\.webp$/);
    await expect(saveCoverPhoto(db, eventId, Buffer.from("bukan gambar"), "image/png")).rejects.toThrow();
    const ev2 = (await db.get<{ photo_path: string }>("SELECT photo_path FROM events WHERE id = ?", eventId))!;
    expect(ev2.photo_path).toBe(ev.photo_path);
  });
});


describe("aktivasi bersamaan & pemantauan", () => {
  it("dua browser menekan Buka Undangan bersamaan: tepat satu yang menang", async () => {
    await addGuests(db, eventId, [{ name: "Amar", pax: 1 }]);
    const [g] = await listGuests(db, eventId);
    const results = await Promise.all(Array.from({ length: 6 }, () => activate(db, g.token, undefined)));
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    expect(results.filter((r) => !r.ok && r.reason === "locked")).toHaveLength(5);
  });
  it("hapus tamu hanya bila belum dipakai, beserta link-nya", async () => {
    await addGuests(db, eventId, [{ name: "Salah Ketik", pax: 1 }, { name: "Amar", pax: 1 }]);
    const [a, b] = await listGuests(db, eventId);
    await deleteGuest(db, a.id);
    expect((await db.get<{ n: number }>("SELECT COUNT(*) n FROM invitation_links WHERE invitation_id = ?", a.id))!.n).toBe(0);
    await setSent(db, b.id, true);
    await expect(deleteGuest(db, b.id)).rejects.toThrow(/tidak bisa dihapus/);
  });
  it("menghitung undangan dibuka dan RSVP bulan ini", async () => {
    await addGuests(db, eventId, [{ name: "A", pax: 1 }, { name: "B", pax: 1 }]);
    const [a, b] = await listGuests(db, eventId);
    const s = await activate(db, a.token, undefined);
    await activate(db, b.token, undefined);
    await submitRsvp(db, a.token, s.ok ? s.secret! : "", "hadir");
    expect(await monthlyUsage(db)).toMatchObject({ opened: 2, rsvp: 1, events: 1 });
  });
});

import { parsePaste } from "@/components/dashboard/AddGuests";
describe("tempel dari Excel", () => {
  it("membaca dua kolom, melewati header, menjaga nama kosong", () => {
    expect(parsePaste("Nama\tJumlah\nAmar Maulana\t2\n\t3\nSinta;1")).toEqual([
      { name: "Amar Maulana", pax: "2" },
      { name: "", pax: "3" },
      { name: "Sinta", pax: "1" },
    ]);
    expect(salutation("Keluarga Ibu Wulan", 4)).toBe("Keluarga Ibu Wulan");
  });
});

describe("dua bahasa", () => {
  it("sapaan, tanggal, dan jam mengikuti bahasa undangan", () => {
    expect(salutation("Amar", 2, null, "en")).toBe("Amar & Partner");
    expect(salutation("Budi", 4, null, "en")).toBe("Budi & Family");
    expect(salutation("Budi", 4, null, "id")).toBe("Budi & Keluarga");
    expect(formatTanggal("2027-02-14", true, "en")).toBe("Sunday, 14 February 2027");
    expect(formatTanggal("2027-02-14")).toBe("Minggu, 14 Februari 2027");
  });
  it("pesan error tersedia dalam dua bahasa", async () => {
    const e = await addGuests(db, eventId, []).catch((x) => x);
    expect(e).toBeInstanceOf(AppError);
    expect(e.text("id")).toBe("Tidak ada baris tamu untuk disimpan.");
    expect(e.text("en")).toBe("There are no guest rows to save.");
  });
  it("bahasa undangan default Indonesia, bisa diganti; bahasa dashboard awalnya kosong", async () => {
    expect((await getEvent(db, eventId))!.invitation_locale).toBe("id");
    await setInvitationLocale(db, eventId, "en");
    expect((await getEvent(db, eventId))!.invitation_locale).toBe("en");
    await expect(setInvitationLocale(db, eventId, "fr")).rejects.toThrow();
    const u = (await getUserByEmail(db, "rani@contoh.test"))!;
    expect(u.locale).toBeNull();
    await setUserLocale(db, u.id, "en");
    expect((await getUserByEmail(db, "rani@contoh.test"))!.locale).toBe("en");
  });
});

describe("konten tambahan & ucapan", () => {
  it("parseExtras membersihkan isian dan membatasi jumlah", () => {
    const x = parseExtras({
      brideFull: "  Rani Puspitasari  ",
      akad: { enabled: true, date: "2099-02-14", time: "25:99" },
      story: Array.from({ length: 9 }, (_, i) => ({ title: `S${i}`, text: "x" })),
      gifts: [{ bank: "BCA", number: "123-456 abc", holder: "Rani" }, { bank: "", number: "1" }],
      livestreamUrl: "https://youtube.com/live/abc",
    });
    expect(x.brideFull).toBe("Rani Puspitasari");
    expect(x.akad.time).toBe("");
    expect(x.story).toHaveLength(6);
    expect(x.gifts).toEqual([{ bank: "BCA", number: "123-456 ", holder: "Rani" }]);
    expect(parseExtras("bukan json").wishesEnabled).toBe(true);
    expect(validLivestream("https://youtube.com/live/abc")).toBe(true);
    expect(validLivestream("https://evil.example/live")).toBe(false);
    expect(validLivestream("http://youtube.com/x")).toBe(false);
  });
  it("hitung mundur memakai jadwal paling awal (akad)", () => {
    const x = parseExtras({ akad: { enabled: true, date: "2099-02-14", time: "08:00" } });
    expect(countdownTarget("2099-02-14", "11:00", x)).toBe("2099-02-14T08:00");
    expect(countdownTarget(null, null, parseExtras({}))).toBeNull();
  });
  it("ucapan hanya dari browser pemegang akses, maksimal 3 per undangan", async () => {
    await addGuests(db, eventId, [{ name: "Amar", pax: 2 }]);
    const g = (await listGuests(db, eventId))[0];
    await expect(addWish(db, g.token, undefined, "Selamat!")).rejects.toThrow();
    const a = await activate(db, g.token, undefined);
    const secret = a.ok ? a.secret! : "";
    await addWish(db, g.token, secret, "Selamat menempuh hidup baru");
    await expect(addWish(db, g.token, "tebakan", "palsu")).rejects.toThrow();
    await addWish(db, g.token, secret, "Dua");
    await addWish(db, g.token, secret, "Tiga");
    await expect(addWish(db, g.token, secret, "Empat")).rejects.toThrow(/Maksimal 3/);
    const w = await listWishes(db, eventId);
    expect(w).toHaveLength(3);
    expect(w[0].name).toBe("Amar & Pendamping");
    await saveExtras(db, eventId, parseExtras({ wishesEnabled: false }));
    const g2 = await addGuests(db, eventId, [{ name: "Sinta", pax: 1 }]);
    expect(g2).toBeTruthy();
  });
});

describe("tema pesanan", () => {
  it("lets the seller set the theme on a manual order and change it later, and rejects unknown themes", async () => {
    const created = await createOrder(db, {
      coupleLabel: "Sari & Dimas", clientEmail: "sari.tema@contoh.test", packageCode: "potret", linkQuota: 10,
      eventDate: "2027-05-01", idempotencyKey: "tema-1", theme: "panggung-cat-air", paid: true,
    });
    let ev = (await getEvent(db, created.eventId))!;
    expect(ev.theme).toBe("panggung-cat-air");
    expect(ev.payment_status).toBe("lunas");

    await updateOrderConfig(db, ev.id, { packageCode: "potret", linkQuota: 10, activeUntil: ev.active_until, paymentStatus: "lunas", theme: "malam-lentera" });
    ev = (await getEvent(db, created.eventId))!;
    expect(ev.theme).toBe("malam-lentera");

    await expect(updateOrderConfig(db, ev.id, { packageCode: "potret", linkQuota: 10, activeUntil: ev.active_until, paymentStatus: "lunas", theme: "tidak-ada" })).rejects.toThrow();
    await expect(createOrder(db, { coupleLabel: "A & B", clientEmail: "ab@contoh.test", packageCode: "klasik", linkQuota: 5, eventDate: "2027-05-01", idempotencyKey: "tema-2", theme: "tidak-ada" })).rejects.toThrow();
    expect((await themeOptions(db)).find((t) => t.code === "panggung-cat-air")).toBeTruthy();
  });
});
