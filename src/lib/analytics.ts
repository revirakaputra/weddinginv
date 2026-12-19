import type { ChannelSales } from "./salesChannels";
import type { Db } from "./db";
import { monthlyUsage } from "./services";
import { sha256 } from "./util";

const WIB_OFFSET = 7 * 60 * 60 * 1000;
const monthPattern = /^20\d{2}-(0[1-9]|1[0-2])$/;

function dayKey(now: Date) {
  return new Date(now.getTime() + WIB_OFFSET).toISOString().slice(0, 10);
}

function monthKey(now: Date) {
  return dayKey(now).slice(0, 7);
}

/** Tanggal (WIB) dalam bulan laporan, sampai hari ini bila bulan itu bulan berjalan. */
export function reportDays(month: string, now = new Date()) {
  const [year, number] = month.split("-").map(Number);
  const length = new Date(Date.UTC(year, number, 0)).getUTCDate();
  const today = dayKey(now);
  return Array.from({ length }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`).filter((day) => day <= today);
}

export function validReportMonth(month: unknown, now = new Date()): month is string {
  return typeof month === "string" && monthPattern.test(month) && month <= monthKey(now);
}

function period(month: string) {
  const [year, number] = month.split("-").map(Number);
  const start = new Date(Date.UTC(year, number - 1, 1) - WIB_OFFSET).toISOString();
  const end = new Date(Date.UTC(year, number, 1) - WIB_OFFSET).toISOString();
  const previous = new Date(Date.UTC(year, number - 2, 1)).toISOString().slice(0, 7);
  return { month, start, end, previous };
}

export function reportPeriods(requested?: string, now = new Date()) {
  const current = period(monthKey(now));
  const selected = validReportMonth(requested, now) ? period(requested) : current;
  return { current, selected, previous: period(selected.previous) };
}

type Period = ReturnType<typeof period>;
export type StorefrontStage = "showcase" | "design" | "preview" | "checkout";

export async function recordStorefrontActivity(
  db: Db, stage: StorefrontStage, slug: string, visitor: string, now = new Date(),
) {
  const visitorHash = sha256(visitor);
  for (const [table, column, key] of [
    ["storefront_activity", "month", monthKey(now)],
    ["storefront_daily", "day", dayKey(now)],
  ] as const) {
    await db.run(
      `INSERT INTO ${table} (${column}, stage, design_slug, visitor_hash)
       SELECT ?, ?, ?, ?
       WHERE ? = '' OR EXISTS (SELECT 1 FROM designs WHERE slug = ? AND published = 1)
       ON CONFLICT DO NOTHING`,
      key, stage, slug, visitorHash, slug, slug,
    );
  }
}

type PaidTotals = { orders: number; revenue: number; gross: number; discounts: number };
type Traffic = { visitors: number; previews: number; checkoutVisitors: number };
type CheckoutTotals = { started: number; paid: number };
type SalesCostEntry = { refunds: number | null; fees: number | null; operations: number | null };
const emptyCosts: SalesCostEntry = { refunds: null, fees: null, operations: null };
const paidColumns = `COUNT(*) AS orders, COALESCE(SUM(amount_idr), 0) AS revenue,
  COALESCE(SUM(price_idr), 0) AS gross, COALESCE(SUM(discount_idr), 0) AS discounts`;


type DesignRow = {
  slug: string; name: string; published: number; views: number; previews: number;
  checkoutVisitors: number; paid: number; revenue: number;
};
/** Baris per desain untuk satu bulan; parameter: bulan, awal dan akhir periode pembayaran. */
const designRows = `WITH traffic AS (
    SELECT design_slug, COUNT(CASE WHEN stage = 'design' THEN 1 END) AS views,
      COUNT(CASE WHEN stage = 'preview' THEN 1 END) AS previews,
      COUNT(CASE WHEN stage = 'checkout' THEN 1 END) AS checkoutVisitors
    FROM storefront_activity WHERE month = ? AND design_slug != '' GROUP BY design_slug
  ), sales AS (
    SELECT design_slug AS slug, COUNT(*) AS paid, SUM(amount_idr) AS revenue
    FROM all_reported_sales WHERE paid_at >= ? AND paid_at < ?
    GROUP BY design_slug
  )
  SELECT d.slug, d.name_id AS name, d.published,
    COALESCE(t.views, 0) AS views, COALESCE(t.previews, 0) AS previews,
    COALESCE(t.checkoutVisitors, 0) AS checkoutVisitors, COALESCE(s.paid, 0) AS paid,
    COALESCE(s.revenue, 0) AS revenue
  FROM designs d LEFT JOIN traffic t ON t.design_slug = d.slug LEFT JOIN sales s ON s.slug = d.slug`;

function channelTotals(db: Db, period?: Period) {
  const query = `SELECT channel, COUNT(*) AS orders, SUM(amount_idr) AS revenue, SUM(platform_fee) AS fees
    FROM all_reported_sales ${period ? "WHERE paid_at >= ? AND paid_at < ?" : ""}
    GROUP BY channel ORDER BY revenue DESC, channel`;
  return db.all<ChannelSales>(query, ...(period ? [period.start, period.end] : []));
}

function paidTotals(db: Db, window?: Period) {
  const query = `SELECT ${paidColumns} FROM all_reported_sales`;
  return window
    ? db.get<PaidTotals>(`${query} WHERE paid_at >= ? AND paid_at < ?`, window.start, window.end)
    : db.get<PaidTotals>(query);
}

function checkoutTotals(db: Db, window: Period) {
  return db.get<CheckoutTotals>(
    `SELECT COUNT(*) AS started, COUNT(CASE WHEN status = 'paid' THEN 1 END) AS paid
     FROM checkouts WHERE created_at >= ? AND created_at < ? AND payment_type IS NOT 'simulasi'`,
    window.start, window.end,
  );
}

function trafficTotals(db: Db, window: Period) {
  return db.get<Traffic>(
    `SELECT COUNT(DISTINCT CASE WHEN stage != 'checkout' THEN visitor_hash END) AS visitors,
       COUNT(DISTINCT CASE WHEN stage = 'preview' THEN visitor_hash END) AS previews,
       COUNT(DISTINCT CASE WHEN stage = 'checkout' THEN visitor_hash END) AS checkoutVisitors
     FROM storefront_activity WHERE month = ?`,
    window.month,
  );
}

export async function saveMonthlySalesCosts(db: Db, month: string, costs: SalesCostEntry) {
  await db.run(
    `INSERT INTO monthly_sales_costs (month, refunds_idr, fees_idr, operations_idr)
     VALUES (?, ?, ?, ?)
     ON CONFLICT (month) DO UPDATE SET refunds_idr = excluded.refunds_idr,
       fees_idr = excluded.fees_idr, operations_idr = excluded.operations_idr`,
    month, costs.refunds, costs.fees, costs.operations,
  );
}

export async function sellerAnalytics(db: Db, requested?: string, now = new Date()) {
  const periods = reportPeriods(requested, now);
  const { current, selected, previous } = periods;
  const [
    lifetime, currentSales, sales, previousSales, checkouts, previousCheckouts, traffic, previousTraffic,
    lifetimeTraffic, channels, lifetimeChannels, packages, designs, designList, dailyDesigns, dailyVisitors, guest, costs,
  ] = await Promise.all([
    paidTotals(db),
    paidTotals(db, current),
    selected === current ? null : paidTotals(db, selected),
    paidTotals(db, previous),
    checkoutTotals(db, selected),
    checkoutTotals(db, previous),
    trafficTotals(db, selected),
    trafficTotals(db, previous),
    db.get<{ visitors: number }>(
      "SELECT COUNT(DISTINCT visitor_hash) AS visitors FROM storefront_activity WHERE stage != 'checkout'",
    ),
    channelTotals(db, selected),
    channelTotals(db),
    db.all<Pick<PaidTotals, "orders" | "revenue"> & { code: string; name: string }>(
      `SELECT p.code, p.name, COUNT(c.id) AS orders, COALESCE(SUM(c.amount_idr), 0) AS revenue
       FROM packages p LEFT JOIN all_reported_sales c ON c.package_code = p.code AND c.paid_at >= ? AND c.paid_at < ?
       GROUP BY p.code, p.name ORDER BY revenue DESC, p.code`,
      selected.start, selected.end,
    ),
    db.all<DesignRow>(
      `${designRows}
       WHERE t.design_slug IS NOT NULL OR s.slug IS NOT NULL
       ORDER BY paid DESC, previews DESC, views DESC, checkoutVisitors DESC, d.slug LIMIT 5`,
      selected.month, selected.start, selected.end,
    ),
    db.all<DesignRow>(
      `${designRows}
       WHERE d.published = 1 OR t.design_slug IS NOT NULL OR s.slug IS NOT NULL
       ORDER BY views DESC, previews DESC, paid DESC, checkoutVisitors DESC, d.slug`,
      selected.month, selected.start, selected.end,
    ),
    db.all<{ slug: string; day: string; views: number; previews: number }>(
      `SELECT design_slug AS slug, day, COUNT(CASE WHEN stage = 'design' THEN 1 END) AS views,
         COUNT(CASE WHEN stage = 'preview' THEN 1 END) AS previews
       FROM storefront_daily WHERE day >= ? AND day <= ? AND design_slug != ''
       GROUP BY design_slug, day`,
      `${selected.month}-01`, `${selected.month}-31`,
    ),
    db.all<{ day: string; visitors: number }>(
      `SELECT day, COUNT(DISTINCT visitor_hash) AS visitors FROM storefront_daily
       WHERE day >= ? AND day <= ? AND stage != 'checkout' GROUP BY day`,
      `${selected.month}-01`, `${selected.month}-31`,
    ),
    monthlyUsage(db, now, selected),
    db.get<SalesCostEntry>(
      "SELECT refunds_idr AS refunds, fees_idr AS fees, operations_idr AS operations FROM monthly_sales_costs WHERE month = ?",
      selected.month,
    ),
  ]);
  const days = reportDays(selected.month, now);
  const visitorsByDay = new Map(dailyVisitors.map((row) => [row.day, row.visitors]));
  const dailyByDesign = new Map(dailyDesigns.map(({ slug, day, views, previews }) => [`${slug}|${day}`, { views, previews }]));
  return {
    periods, lifetime: lifetime!, currentSales: currentSales!, sales: sales ?? currentSales!,
    previousSales: previousSales!, checkouts: checkouts!, previousCheckouts: previousCheckouts!,
    traffic: traffic!, previousTraffic: previousTraffic!, lifetimeTraffic: lifetimeTraffic!.visitors,
    channels, lifetimeChannels, packages, designs, guest, costs: costs ?? emptyCosts,
    days, dailyVisitors: days.map((day) => visitorsByDay.get(day) ?? 0),
    allDesigns: designList.map((design) => ({
      ...design,
      daily: days.map((day) => dailyByDesign.get(`${design.slug}|${day}`) ?? { views: 0, previews: 0 }),
    })),
  };
}
