import { deleteEvent } from "@/lib/deleteEvent";
import { revenueFor } from "@/lib/salesChannels";
import { createOrder } from "@/lib/services";
import { afterEach, beforeEach, expect, it } from "vitest";
import { createClient } from "@libsql/client";
import { Database, migrate } from "@/lib/db";
import { recordStorefrontActivity, reportPeriods, saveMonthlySalesCosts, sellerAnalytics } from "@/lib/analytics";

let db: Database;
const now = new Date("2027-02-01T04:00:00.000Z");

beforeEach(async () => {
  db = new Database(createClient({ url: ":memory:" }));
  await migrate(db);
});

afterEach(() => db.close());

it("uses the first day of the month in WIB, including December to January", () => {
  const midnight = new Date("2026-12-31T17:00:00Z");
  expect(reportPeriods(undefined, midnight)).toMatchObject({
    current: { month: "2027-01", start: "2026-12-31T17:00:00.000Z", end: "2027-01-31T17:00:00.000Z" },
    previous: { month: "2026-12" },
  });
  expect(reportPeriods(undefined, new Date(midnight.getTime() - 1)).current.month).toBe("2026-12");
  expect(reportPeriods("2027-03", now).selected.month).toBe("2027-02");
});

it("uses paid dates for revenue and checkout creation dates for conversion", async () => {
  const attempts = [
    ["before", "2026-12-30T17:00:00.000Z", "2026-12-31T16:59:59.999Z", "paid", "qris"],
    ["first", "2026-12-31T16:59:59.999Z", "2026-12-31T17:00:00.000Z", "paid", "qris"],
    ["last", "2027-01-30T17:00:00.000Z", "2027-01-31T16:59:59.999Z", "paid", "qris"],
    ["next", "2027-01-31T16:59:59.999Z", "2027-01-31T17:00:00.000Z", "paid", "qris"],
    ["pending", "2027-01-31T16:59:59.999Z", null, "pending", null],
    ["simulated", "2027-01-31T16:59:59.999Z", "2027-01-31T16:59:59.999Z", "paid", "simulasi"],
  ];
  for (const [id, created, paid, status, payment] of attempts) {
    await db.run(
      `INSERT INTO checkouts (id, email, name, couple_label, event_date, package_code, theme, design_slug,
         locale, price_idr, discount_idr, amount_idr, status, created_at, paid_at, payment_type)
       VALUES (?, 'guest@example.test', 'Guest', 'Test', '2027-03-01', 'klasik', 'klasik',
         'klasik', 'id', 29000, 1000, 28000, ?, ?, ?, ?)`,
      id, status, created, paid, payment,
    );
  }
  expect((await sellerAnalytics(db, "2027-01", now)).costs.refunds).toBeNull();
  await saveMonthlySalesCosts(db, "2027-01", { refunds: 0, fees: 900, operations: null });
  await saveMonthlySalesCosts(db, "2027-01", { refunds: 3000, fees: 900, operations: 0 });
  const report = await sellerAnalytics(db, "2027-01", now);
  expect(report.sales).toEqual({ orders: 2, revenue: 56000, gross: 58000, discounts: 2000 });
  expect(report.currentSales.revenue).toBe(28000);
  expect(report.lifetime.revenue).toBe(112000);
  expect(report.previousSales.orders).toBe(1);
  expect(report.checkouts).toEqual({ started: 3, paid: 2 });
  expect(report.packages.find((pkg) => pkg.code === "klasik")?.orders).toBe(2);
  expect(report.designs[0]).toMatchObject({ slug: "klasik", paid: 2 });
  expect(report.costs).toEqual({ refunds: 3000, fees: 900, operations: 0 });
});

it("deduplicates browser visits across stages and months and limits the design ranking to five", async () => {
  const january = new Date("2027-01-14T00:00:00Z");
  await recordStorefrontActivity(db, "showcase", "", "a", january);
  await recordStorefrontActivity(db, "showcase", "", "a", january);
  await recordStorefrontActivity(db, "design", "tirai-beludru", "a", january);
  await recordStorefrontActivity(db, "preview", "tirai-beludru", "a", january);
  await recordStorefrontActivity(db, "preview", "tirai-beludru", "b", january);
  await recordStorefrontActivity(db, "checkout", "tirai-beludru", "a", january);
  await recordStorefrontActivity(db, "checkout", "tirai-beludru", "checkout-only", january);
  await recordStorefrontActivity(db, "preview", "missing-design", "invalid", january);
  for (let i = 0; i < 6; i++) {
    await db.run("INSERT INTO designs (slug, theme, name_id, name_en, published) VALUES (?, 'klasik', ?, '', 1)", `design-${i}`, `Design ${i}`);
    await recordStorefrontActivity(db, "preview", `design-${i}`, "a", january);
  }
  await recordStorefrontActivity(db, "showcase", "", "a", now);
  const report = await sellerAnalytics(db, "2027-01", now);
  expect(report.traffic).toEqual({ visitors: 2, previews: 2, checkoutVisitors: 2 });
  expect(report.lifetimeTraffic).toBe(2);
  expect(report.designs).toHaveLength(5);
  expect(report.designs[0]).toMatchObject({ slug: "tirai-beludru", views: 1, previews: 2, checkoutVisitors: 2 });
});

it("counts unique visitors per design per WIB day and lists every published design", async () => {
  // 2027-01-13 23:30 WIB and 2027-01-14 00:30 WIB fall on different days.
  const lateOn13th = new Date("2027-01-13T16:30:00Z");
  const earlyOn14th = new Date("2027-01-13T17:30:00Z");
  await db.run("INSERT INTO designs (slug, theme, name_id, name_en, published) VALUES ('sepi', 'klasik', 'Sepi', '', 1)");
  await recordStorefrontActivity(db, "design", "tirai-beludru", "a", lateOn13th);
  await recordStorefrontActivity(db, "design", "tirai-beludru", "a", lateOn13th);
  await recordStorefrontActivity(db, "design", "tirai-beludru", "a", earlyOn14th);
  await recordStorefrontActivity(db, "design", "tirai-beludru", "b", earlyOn14th);
  await recordStorefrontActivity(db, "preview", "tirai-beludru", "b", earlyOn14th);
  await recordStorefrontActivity(db, "showcase", "", "c", earlyOn14th);
  await recordStorefrontActivity(db, "checkout", "tirai-beludru", "d", earlyOn14th);

  const report = await sellerAnalytics(db, "2027-01", now);
  expect(report.days).toHaveLength(31);
  expect(report.dailyVisitors[12]).toBe(1);
  expect(report.dailyVisitors[13]).toBe(3);

  const published = await db.all<{ slug: string }>("SELECT slug FROM designs WHERE published = 1");
  expect(report.allDesigns.map((design) => design.slug).sort()).toEqual(published.map((row) => row.slug).sort());
  const curtain = report.allDesigns[0];
  expect(curtain).toMatchObject({ slug: "tirai-beludru", views: 2, previews: 1, checkoutVisitors: 1 });
  expect(curtain.daily[12]).toEqual({ views: 1, previews: 0 });
  expect(curtain.daily[13]).toEqual({ views: 2, previews: 1 });
  expect(report.allDesigns.find((design) => design.slug === "sepi")?.daily.every((day) => day.views === 0)).toBe(true);

  const current = await sellerAnalytics(db, undefined, new Date("2027-02-03T01:00:00Z"));
  expect(current.days).toEqual(["2027-02-01", "2027-02-02", "2027-02-03"]);
});

it("counts manual revenue once in the WIB payment month without adding website checkouts", async () => {
  const input = {
    coupleLabel: "Ayu & Bima", clientEmail: "manual@example.test", packageCode: "potret", theme: "klasik",
    linkQuota: 10, eventDate: "2027-05-01", idempotencyKey: "manual-sale", paid: true,
    external: { channel: "Shopee", date: "2025-01-01", amount: "159000", fee: "9000" },
  };
  await createOrder(db, input);
  await createOrder(db, input);
  const report = await sellerAnalytics(db, "2025-01", now);
  expect(report.channels).toEqual([{ channel: "Shopee", orders: 1, revenue: 159000, fees: 9000 }]);
  expect(report.sales.revenue).toBe(159000);
  await createOrder(db, { ...input, idempotencyKey: "second-sale", external: { ...input.external, date: "2025-02-01", channel: "Tokopedia" } });
  const feb = await sellerAnalytics(db, "2025-02", now);
  expect(revenueFor(feb.channels, "Shopee")).toBe(0);
  expect(revenueFor(feb.channels, "Tokopedia")).toBe(159000);
  expect(revenueFor(feb.lifetimeChannels, "")).toBe(318000);
  expect(revenueFor(feb.lifetimeChannels, "Shopee")).toBe(159000);
  expect(revenueFor(feb.lifetimeChannels, "Website")).toBe(0);
  expect(report.previousSales.revenue).toBe(0);
  expect(report.designs[0]).toMatchObject({ slug: "klasik", paid: 1, revenue: 159000 });
  expect(report.packages[0]).toMatchObject({ code: "potret", orders: 1 });
  expect(report.checkouts.started).toBe(0);
  await expect(createOrder(db, { ...input, idempotencyKey: "bad-fee", external: { ...input.external, fee: "160000" } })).rejects.toThrow();
});

it("deletes only selected orders and their sales while keeping the account and other events", async () => {
  await db.run("PRAGMA foreign_keys = ON");
  const input = { coupleLabel: "Ayu & Bima", clientEmail: "one@example.test", packageCode: "potret",
    linkQuota: 10, eventDate: "2027-05-01", paid: true };
  const first = await createOrder(db, { ...input, idempotencyKey: "manual",
    external: { channel: "Shopee", date: "2025-01-01", amount: "159000", fee: "5000" } });
  const second = await createOrder(db, { ...input, idempotencyKey: "website" });
  const third = await createOrder(db, { ...input, idempotencyKey: "keep" });
  await db.run(`INSERT INTO checkouts (id,email,name,couple_label,event_date,package_code,theme,locale,price_idr,amount_idr,status,paid_at,event_id)
    VALUES ('shop','one@example.test','Ayu','Ayu & Bima','2027-05-01','potret','klasik','id',29000,29000,'paid','2025-01-02T00:00:00.000Z',?)`, second.eventId);
  await db.run("INSERT INTO chat_messages(id,event_id,sender,body) VALUES ('test',?,'admin','hello')", first.eventId);
  await db.run("INSERT INTO discount_codes(code,percent,used_count) VALUES ('TEST',10,1)");
  await db.run("UPDATE checkouts SET discount_code='TEST' WHERE id='shop'");
  await deleteEvent(db, first.eventId);
  expect((await sellerAnalytics(db, "2025-01", now)).sales.revenue).toBe(29000);
  expect(await db.all("SELECT id FROM chat_messages")).toHaveLength(0);
  expect(await db.all("SELECT id FROM events WHERE owner_user_id = ?", first.userId)).toHaveLength(2);
  await deleteEvent(db, second.eventId);
  expect(await db.all("SELECT id FROM events WHERE owner_user_id = ?", first.userId)).toEqual([{ id: third.eventId }]);
  expect(await db.all("SELECT id FROM users WHERE id = ?", first.userId)).toHaveLength(1);
  await deleteEvent(db, second.eventId);
  expect(await db.all("SELECT id FROM checkouts")).toHaveLength(0);
  expect(await db.all("SELECT used_count FROM discount_codes WHERE code='TEST'")).toEqual([{ used_count: 0 }]);
  const report = await sellerAnalytics(db, "2025-01", now);
  expect(report.sales.revenue).toBe(0);
  expect(report.lifetime.orders).toBe(0);
  expect(report.channels).toHaveLength(0);
});
