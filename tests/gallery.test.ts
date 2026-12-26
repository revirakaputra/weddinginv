import { afterEach, beforeEach, describe, expect, it } from "vitest";
import sharp from "sharp";
import os from "os";
import path from "path";
import fs from "fs";
import { openDb, type Database } from "@/lib/db";
import { createOrder } from "@/lib/services";
import { deleteEvent } from "@/lib/deleteEvent";
import {
  addGalleryPhoto, invitationVideo, listGallery, MAX_GALLERY, moveGalleryPhoto, removeGalleryPhoto, removeVideoFile,
  saveVideoFile, setGalleryFocus, setVideoYoutube, sniffVideo, youtubeId,
} from "@/lib/gallery";
import { focusPosition, slotPhotoIndex } from "@/lib/focus";
import { readObjectRange } from "@/lib/storage";

let db: Database;
let dir: string;
let png: Buffer;

async function order(pkg: "klasik" | "potret", key: string, theme = "sinema-kita") {
  const { eventId } = await createOrder(db, { coupleLabel: "Rani & Arga", clientEmail: `${key}@contoh.test`, packageCode: pkg, linkQuota: 5, eventDate: "2099-02-14", idempotencyKey: key });
  await db.run("UPDATE events SET theme = ? WHERE id = ?", theme, eventId);
  return eventId;
}
const mp4 = (n = 2000) => { const b = new Uint8Array(n); b.set([0, 0, 0, 0x20, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d]); return b; };

beforeEach(async () => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "galeri-db-"));
  process.env.UPLOAD_DIR = path.join(dir, "uploads");
  db = await openDb("file:" + path.join(dir, "t.db").replace(/\\/g, "/"));
  png ??= await sharp({ create: { width: 900, height: 600, channels: 3, background: "#9fb2c0" } }).png().toBuffer();
});
afterEach(() => {
  db.close();
  try { fs.rmSync(dir, { recursive: true, force: true }); } catch { /* Windows */ }
});

describe("titik fokus", () => {
  it("menaruh titik fokus di tengah layar bila tepi foto mengizinkan", () => {
    // Foto lebar 1672x941 di layar HP 390x844: pasangan di 37,7% harus tepat di tengah.
    const p = focusPosition(1672, 941, 390, 844, 37.7, 66);
    const k = 844 / 941, dw = 1672 * k;
    const left = -(dw - 390) * p.x / 100;
    expect(left + 0.377 * dw).toBeCloseTo(195, 0);
    expect(p.y).toBe(50); // tinggi pas, tidak ada ruang geser vertikal
  });
  it("berhenti di tepi foto", () => {
    expect(focusPosition(1000, 1000, 390, 844, 0, 50).x).toBe(0);
    expect(focusPosition(1000, 1000, 390, 844, 100, 50).x).toBe(100);
  });
  it("membagi foto ke tujuh bagian, penutup kembali ke foto pertama", () => {
    expect([0, 1, 2, 3, 4, 5, 6].map((s) => slotPhotoIndex(s, 2))).toEqual([0, 1, 0, 1, 0, 1, 0]);
    expect([0, 1, 2, 3, 4, 5, 6].map((s) => slotPhotoIndex(s, 7))).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(slotPhotoIndex(3, 0)).toBe(-1);
  });
});

describe("link & file video", () => {
  it("mengenali link YouTube", () => {
    expect(youtubeId("https://youtu.be/dQw4w9WgXcQ?si=x")).toBe("dQw4w9WgXcQ");
    expect(youtubeId("https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=3")).toBe("dQw4w9WgXcQ");
    expect(youtubeId("https://m.youtube.com/shorts/dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
    expect(youtubeId("https://evil.test/watch?v=dQw4w9WgXcQ")).toBeNull();
    expect(youtubeId("javascript:alert(1)")).toBeNull();
  });
  it("mengenali MP4, MOV, WebM dari isinya", () => {
    expect(sniffVideo(mp4())).toBe("video/mp4");
    const mov = mp4(); mov.set([0x71, 0x74, 0x20, 0x20], 8);
    expect(sniffVideo(mov)).toBe("video/quicktime");
    expect(sniffVideo(new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 0, 0, 0, 0, 0, 0, 0, 0]))).toBe("video/webm");
    expect(sniffVideo(new TextEncoder().encode("<html>bukan video</html>"))).toBeNull();
  });
});

describe("galeri Sinema Kita", () => {
  it("hanya untuk Sinema Kita di Premium, maksimal 7 foto", async () => {
    const biasa = await order("klasik", "b1");
    await expect(addGalleryPhoto(db, biasa, png, "image/png")).rejects.toThrow(/Biasa/);
    const lain = await order("potret", "p0", "klasik");
    await expect(addGalleryPhoto(db, lain, png, "image/png")).rejects.toThrow(/Sinema Kita/);

    const ev = await order("potret", "p1");
    for (let i = 0; i < MAX_GALLERY; i++) await addGalleryPhoto(db, ev, png, "image/png");
    await expect(addGalleryPhoto(db, ev, png, "image/png")).rejects.toThrow(/7 foto/);
    expect((await listGallery(db, ev)).length).toBe(7);
    await expect(addGalleryPhoto(db, ev, Buffer.from("bukan gambar"), "image/png")).rejects.toThrow();
  });

  it("titik fokus, urutan, hapus, dan acara lain tidak bisa disentuh", async () => {
    const ev = await order("potret", "p2");
    const other = await order("potret", "p3");
    const a = await addGalleryPhoto(db, ev, png, "image/png");
    const b = await addGalleryPhoto(db, ev, png, "image/png");
    await setGalleryFocus(db, ev, a, 140, -5);
    expect((await listGallery(db, ev))[0]).toMatchObject({ id: a, focus_x: 100, focus_y: 0 });
    await moveGalleryPhoto(db, ev, b, -1);
    expect((await listGallery(db, ev)).map((r) => r.id)).toEqual([b, a]);
    await expect(setGalleryFocus(db, other, a, 10, 10)).rejects.toThrow(/tidak ditemukan/);
    await expect(removeGalleryPhoto(db, other, a)).rejects.toThrow(/tidak ditemukan/);
    const file = path.join(process.env.UPLOAD_DIR!, (await listGallery(db, ev))[1].path);
    expect(fs.existsSync(file)).toBe(true);
    await removeGalleryPhoto(db, ev, a);
    expect(fs.existsSync(file)).toBe(false);
    expect((await listGallery(db, ev)).map((r) => r.id)).toEqual([b]);
  });

  it("video: link YouTube, file dengan batas ukuran, bisa dibaca sebagian, dan ikut terhapus bersama acara", async () => {
    const ev = await order("potret", "p4");
    await expect(setVideoYoutube(db, ev, "https://contoh.test/video")).rejects.toThrow(/YouTube/);
    await setVideoYoutube(db, ev, "https://youtu.be/dQw4w9WgXcQ");
    let row = (await db.get<{ id: string; video_path: string | null; video_type: string | null; video_version: number; video_youtube: string | null }>("SELECT id, video_path, video_type, video_version, video_youtube FROM events WHERE id = ?", ev))!;
    expect(invitationVideo(row)).toEqual({ kind: "youtube", id: "dQw4w9WgXcQ" });

    await expect(saveVideoFile(db, ev, new Uint8Array(41 * 1024 * 1024), "video/mp4")).rejects.toThrow(/40 MB/);
    await expect(saveVideoFile(db, ev, new TextEncoder().encode("bukan video sama sekali"), "video/mp4")).rejects.toThrow(/MP4/);
    await saveVideoFile(db, ev, mp4(5000), "video/mp4");
    row = (await db.get<typeof row>("SELECT id, video_path, video_type, video_version, video_youtube FROM events WHERE id = ?", ev))!;
    expect(invitationVideo(row)).toMatchObject({ kind: "file", type: "video/mp4" });
    const part = (await readObjectRange(row.video_path!, 100, 199))!;
    expect(part).toMatchObject({ size: 5000, start: 100, end: 199 });
    expect(part.length).toBe(100);

    await addGalleryPhoto(db, ev, png, "image/png");
    const files = await deleteEvent(db, ev);
    expect(files).toContain(row.video_path);
    expect(files.some((f) => f.includes("galeri-"))).toBe(true);
    expect(await listGallery(db, ev)).toEqual([]);
  });

  it("hapus file video kembali ke link YouTube", async () => {
    const ev = await order("potret", "p5");
    await setVideoYoutube(db, ev, "https://youtu.be/dQw4w9WgXcQ");
    await saveVideoFile(db, ev, mp4(), "video/mp4");
    await removeVideoFile(db, ev);
    const row = (await db.get<{ id: string; video_path: string | null; video_type: string | null; video_version: number; video_youtube: string | null }>("SELECT id, video_path, video_type, video_version, video_youtube FROM events WHERE id = ?", ev))!;
    expect(invitationVideo(row)).toEqual({ kind: "youtube", id: "dQw4w9WgXcQ" });
  });
});

describe("Kabut Pagi photo slots", () => {
  it("keeps the first photo on the face sections and rotates the rest", async () => {
    const { kabutPhotoIndex } = await import("@/lib/focus");
    expect(kabutPhotoIndex("opening", 0)).toBe(-1);
    expect(["opening", "couple", "closing", "events"].map((s) => kabutPhotoIndex(s as "opening", 1))).toEqual([0, 0, 0, 0]);
    expect((["names", "greeting", "quote", "events", "video", "rsvp", "gift"] as const).map((s) => kabutPhotoIndex(s, 4))).toEqual([1, 2, 3, 1, 2, 3, 1]);
    expect(kabutPhotoIndex("closing", 7)).toBe(0);
  });
  it("accepts kabut-pagi as a gallery theme", async () => {
    const { isGalleryTheme } = await import("@/lib/gallery");
    expect(isGalleryTheme("kabut-pagi")).toBe(true);
    expect(isGalleryTheme("klasik")).toBe(false);
  });
});

describe("Sepucuk Surat colours", () => {
  it("maps each colour theme to its variant and keeps titles intact in initials", async () => {
    const { suratWarna, isSuratTheme, suratInitials, kata, SURAT_THEMES } = await import("@/components/invitation/sepucuk-surat/warna");
    const { THEMES } = await import("@/lib/services");
    const { isGalleryTheme } = await import("@/lib/gallery");
    expect(SURAT_THEMES.length).toBe(6);
    for (const t of SURAT_THEMES) { expect(THEMES).toContain(t); expect(isGalleryTheme(t)).toBe(true); }
    expect(suratWarna("sepucuk-midnight")).toBe("midnight");
    expect(suratWarna("klasik")).toBe("putih");
    expect(isSuratTheme("kabut-pagi")).toBe(false);
    expect(suratInitials("dr. Muhammad Fadhlurrahman, Sp.OG", "Siti Nurhaliza, S.Farm.", "id")).toBe("M&S");
    expect(kata("dr. Bima", "id")).toEqual([{ t: "dr.", s: 0.74 }, { t: "BIMA", s: 1 }]);
  });
});

describe("Jalan Berdua", () => {
  it("is a photo theme with its own design row", async () => {
    const { THEMES } = await import("@/lib/services");
    const { isGalleryTheme } = await import("@/lib/gallery");
    const fs = await import("fs");
    expect(THEMES).toContain("jalan-berdua");
    expect(isGalleryTheme("jalan-berdua")).toBe(true);
    const sql = fs.readFileSync("db/migrations/034_jalan_berdua.sql", "utf8");
    expect(sql).toMatch(/'jalan-berdua', 'jalan-berdua'[\s\S]*'potret', '\/themes\/jalan-berdua\/sampul\.webp', 0,/);
  });
});
