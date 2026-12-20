import { afterEach, beforeEach, describe, expect, it } from "vitest";
import os from "os";
import path from "path";
import fs from "fs";
import { openDb, type Database } from "@/lib/db";
import { categoriesOf, cleanStorefront, filterDesigns, getPublishedDesign, newArrivals, PAGE_SIZE, publishedDesigns, saveDesign, type DesignInput } from "@/lib/catalog";

let db: Database;
let dir: string;
beforeEach(async () => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "katalog-"));
  db = await openDb("file:" + path.join(dir, "t.db").replace(/\\/g, "/"));
});
afterEach(() => {
  db.close();
  try { fs.rmSync(dir, { recursive: true, force: true }); } catch { /* Windows */ }
});

const input = (over: Partial<DesignInput> = {}): DesignInput => ({
  slug: "contoh", theme: "klasik", nameId: "Contoh", nameEn: "Sample", descId: "", descEn: "", category: "modern",
  colors: "Pink, gold", packages: ["klasik"], thumbnail: "", gallery: "", demoUrl: "", featured: false, published: true, sortOrder: 50, ...over,
});

describe("katalog", () => {
  it("desain bawaan terbit dengan harga mulai dari paket termurah", async () => {
    const ds = await publishedDesigns(db, "id");
    expect(ds.map((d) => d.slug).sort()).toEqual(["bilik-foto", "burgundy", "gapura-bali", "klasik", "malam-lentera", "minangkabau", "panggung-cat-air", "sakura-fuji", "taman-kertas", "taman-pegunungan", "tirai-beludru", "wayang-kulit"]);
    expect(ds.find((d) => d.slug === "tirai-beludru")?.featured).toBe(true);
    expect(ds.find((d) => d.slug === "taman-pegunungan")?.featured).toBe(true);
    expect(ds.find((d) => d.slug === "minangkabau")).toMatchObject({
      theme: "minangkabau", packages: ["potret"], fromPrice: 49000,
    });
    expect(ds.filter((d) => d.slug !== "minangkabau").every((d) => d.fromPrice === 29000)).toBe(true);
    expect(categoriesOf(ds).map((c) => c.key).sort()).toEqual(["classic", "floral", "luxury", "traditional", "vintage"]);
    // Bagian "terbaru" tidak mengulang daftar unggulan.
    expect(newArrivals(ds, ds)).toEqual([]);
  });

  it("draft tersembunyi; paket hanya Potret menaikkan harga mulai", async () => {
    await saveDesign(db, input({ slug: "draft", published: false }), true);
    await saveDesign(db, input({ slug: "potret-saja", packages: ["potret"] }), true);
    expect(await getPublishedDesign(db, "draft", "id")).toBeNull();
    const p = (await getPublishedDesign(db, "potret-saja", "en"))!;
    expect(p.fromPrice).toBe(49000);
    expect(p.colors).toEqual(["pink", "gold"]);
    expect(p.name).toBe("Sample");
  });

  it("menolak URL berbahaya dan slug ganda", async () => {
    await expect(saveDesign(db, input({ thumbnail: "javascript:alert(1)" }), true)).rejects.toThrow();
    await expect(saveDesign(db, input({ gallery: "//evil.test/x.png" }), true)).rejects.toThrow();
    await expect(saveDesign(db, input({ slug: "klasik" }), true)).rejects.toThrow();
  });

  it("cari, saring, urut, halaman — siap untuk 100+ desain", async () => {
    for (let i = 0; i < 40; i++) {
      await saveDesign(db, input({ slug: `d${i}`, nameId: `Desain ${String(i).padStart(2, "0")}`, category: i % 2 ? "floral" : "modern", colors: i % 3 ? "gold" : "navy", packages: i % 4 ? ["klasik", "potret"] : ["potret"] }), true);
    }
    const all = await publishedDesigns(db, "id");
    expect(all.length).toBe(52);
    const p1 = filterDesigns(all, { page: 1 }, "id");
    expect(p1.items.length).toBe(PAGE_SIZE);
    expect(p1.pages).toBe(Math.ceil(all.length / PAGE_SIZE));
    expect(filterDesigns(all, { category: "floral" }, "id").total).toBe(21);
    expect(filterDesigns(all, { color: "navy" }, "id").total).toBe(15);
    expect(filterDesigns(all, { q: "desain 07" }, "id").items.map((d) => d.slug)).toEqual(["d7"]);
    const az = filterDesigns(all, { sort: "name-asc", category: "modern" }, "id").items.map((d) => d.name);
    expect(az).toEqual([...az].sort((a, b) => a.localeCompare(b, "id")));
    const price = filterDesigns(all, { sort: "price-desc" }, "id").items;
    expect(price[0].fromPrice).toBe(49000);
    expect(filterDesigns(all, { page: 99 }, "id").page).toBe(p1.pages);
  });

  it("pengaturan etalase dibersihkan", () => {
    const sf = cleanStorefront({
      announcement: { enabled: true, text: { id: "Halo", en: "" }, link: "javascript:x" },
      banners: [{ title: { id: "Diskon" }, ctaUrl: "https://contoh.test/a" }, { title: {} }],
      support: { whatsapp: "0812-3456-789", instagram: "@toko.undangan", email: "bukan" },
    });
    expect(sf.announcement.link).toBe("");
    expect(sf.banners.length).toBe(1);
    expect(sf.support.whatsapp).toBe("628123456789");
    expect(sf.support.instagram).toBe("toko.undangan");
    expect(sf.support.email).toBe("");
  });
});
