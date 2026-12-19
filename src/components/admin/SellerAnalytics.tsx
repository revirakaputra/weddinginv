import Link from "next/link";
import Form from "next/form";
import type { sellerAnalytics } from "@/lib/analytics";
import { formatRupiah } from "@/lib/format";
import RevenueCard from "./RevenueCard";
import SalesCostsForm from "./SalesCostsForm";

const count = new Intl.NumberFormat("en-US");
const percent = new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 1 });
const monthName = new Intl.DateTimeFormat("en-US", { year: "numeric", month: "long", timeZone: "UTC" });
const labelMonth = (month: string) => monthName.format(new Date(`${month}-01T00:00:00Z`));
const ratio = (numerator: number, denominator: number) => denominator ? percent.format(numerator / denominator) : "—";
const average = ({ revenue, orders }: { revenue: number; orders: number }) => orders ? formatRupiah(Math.round(revenue / orders)) : "—";

function Metric({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <div className="card min-w-0 space-y-1 p-4">
      <p className="text-xs font-medium text-stone-600">{label}</p>
      <p className="break-words text-2xl font-bold text-olive-700">{value}</p>
      <p className="text-xs text-stone-500">{detail}</p>
    </div>
  );
}

function StatsList({ stats }: { stats: readonly (readonly [label: string, value: string])[] }) {
  return (
    <dl className="divide-y divide-stone-100">
      {stats.map(([label, value]) => (
        <div key={label} className="flex items-start justify-between gap-4 py-2.5 text-sm">
          <dt className="text-stone-600">{label}</dt>
          <dd className="text-right font-semibold tabular-nums text-ink">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

type Report = Awaited<ReturnType<typeof sellerAnalytics>>;

function MonthComparison({ report }: { report: Report }) {
  const { traffic, previousTraffic, sales, previousSales, periods, designs } = report;
  const selected = labelMonth(periods.selected.month);
  const previous = labelMonth(periods.previous.month);
  const partial = periods.current.month === periods.selected.month;
  const rows = [
    ["Store visitors", traffic.visitors, previousTraffic.visitors],
    ["Preview visitors", traffic.previews, previousTraffic.previews],
    ["Checkout visitors", traffic.checkoutVisitors, previousTraffic.checkoutVisitors],
  ] as const;
  const peak = Math.max(1, ...rows.flatMap(([, a, b]) => [a, b]));
  const difference = sales.revenue - previousSales.revenue;
  const leader = designs[0];
  return (
    <section className="card min-w-0 p-4" aria-labelledby="sales-funnel">
      <h3 id="sales-funnel" className="font-semibold text-ink">Visitors by stage</h3>
      <div className="my-4 flex flex-wrap gap-x-5 gap-y-1 text-xs text-stone-700">
        {[selected, previous].map((label, i) => (
          <span key={label} className="flex items-center gap-2">
            <span className={i ? "size-3 rounded-sm bg-stone-400" : "size-3 rounded-sm bg-olive-700"} />
            {label}{!i && partial && " to date"}
          </span>
        ))}
      </div>
      {rows.map(([label, current, prior]) => (
        <div key={label} className="mb-3 text-sm">
          <p className="font-medium text-ink">{label}</p>
          {[current, prior].map((value, i) => (
            <div key={i} className="flex items-center gap-3 text-xs tabular-nums">
              <span className="flex-1 rounded-sm bg-stone-100" aria-hidden="true">
                <span className={i ? "block h-2 rounded-sm bg-stone-400" : "block h-2 rounded-sm bg-olive-700"}
                  style={{ width: (100 * value / peak) + "%" }} />
              </span>
              <span className="min-w-12 text-right"><span className="sr-only">{i ? previous : selected} </span>{count.format(value)}</span>
            </div>
          ))}
        </div>
      ))}
      <p className="text-xs text-stone-600">Unique browsers per stage. Visitors can skip stages.</p>
      <div className="mt-4 space-y-1 border-t border-stone-200 pt-3 text-sm text-ink">
        <p>Revenue {partial && "so far "}{difference === 0 ? "matches" :
          "is " + formatRupiah(Math.abs(difference)) + (difference > 0 ? " above" : " below")} the full {previous} total.</p>
        {leader?.paid > 0 && <p>{leader.name} {designs[1]?.paid === leader.paid ? "shares the lead" : "leads"} with {count.format(leader.paid)} paid {leader.paid === 1 ? "order" : "orders"}.</p>}
        {report.checkouts.started > 0 && <p>{count.format(report.checkouts.paid)} of {count.format(report.checkouts.started)} checkouts started in {selected} were paid.</p>}
      </div>
    </section>
  );
}

const dayLabel = (day: string) => String(Number(day.slice(8)));

/** Satu batang per hari; tinggi relatif terhadap max agar desain bisa dibandingkan. */
function DailyBars({ days, values, max, label, describe }: {
  days: string[]; values: number[]; max: number; label: string; describe: (i: number) => string;
}) {
  const total = values.reduce((sum, value) => sum + value, 0);
  const busiest = values.indexOf(Math.max(...values));
  const summary = total ? `${label}: ${count.format(total)} in total, busiest on ${days[busiest]} with ${count.format(values[busiest])}` : `${label}: none yet`;
  return (
    <div role="img" aria-label={summary} className="flex h-10 items-end gap-px">
      {values.map((value, i) => (
        <span key={days[i]} title={describe(i)} className="min-w-[3px] flex-1 rounded-t-sm bg-olive-500"
          style={{ height: max && value ? `${Math.max(8, (value / max) * 100)}%` : "2px", opacity: value ? 1 : 0.25 }} />
      ))}
    </div>
  );
}

function DailyVisitors({ report }: { report: Report }) {
  const { days, dailyVisitors } = report;
  const max = Math.max(0, ...dailyVisitors);
  return (
    <section className="card p-4 lg:col-span-2" aria-labelledby="daily-visitors">
      <h3 id="daily-visitors" className="font-semibold text-ink">Daily store visitors</h3>
      <p className="mt-1 text-xs text-stone-600">Unique browsers each day (Asia/Jakarta) on the showcase, design and preview pages.</p>
      <div className="mt-3">
        <DailyBars days={days} values={dailyVisitors} max={max} label="Store visitors"
          describe={(i) => `${days[i]}: ${count.format(dailyVisitors[i])} visitors`} />
        <div className="mt-1 flex justify-between text-[10px] text-stone-500">
          <span>{days[0] && dayLabel(days[0])}</span><span>{days.at(-1) && dayLabel(days.at(-1)!)}</span>
        </div>
      </div>
    </section>
  );
}

function AllDesigns({ report }: { report: Report }) {
  const { days, allDesigns } = report;
  const max = Math.max(0, ...allDesigns.flatMap((design) => design.daily.map((day) => day.views)));
  return (
    <section className="card p-4 lg:col-span-2" aria-labelledby="all-designs">
      <h3 id="all-designs" className="font-semibold text-ink">All designs</h3>
      <p className="mt-1 text-xs text-stone-600">
        Unique visitors for each design this month, most viewed first. The bars show detail-page visitors per day;
        point at a bar for that day’s detail and preview visitors. Daily counts start from when daily tracking was switched on.
      </p>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead>
            <tr className="border-b border-stone-200 text-left text-xs text-stone-600">
              <th scope="col" className="py-2 pr-3 font-medium">Design</th>
              <th scope="col" className="px-2 py-2 text-right font-medium">Detail</th>
              <th scope="col" className="px-2 py-2 text-right font-medium">Preview</th>
              <th scope="col" className="px-2 py-2 text-right font-medium">Checkout</th>
              <th scope="col" className="px-2 py-2 text-right font-medium">Paid</th>
              <th scope="col" className="px-2 py-2 text-right font-medium">Revenue</th>
              <th scope="col" className="w-[38%] py-2 pl-3 font-medium">Detail visitors per day</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {allDesigns.map((design) => (
              <tr key={design.slug}>
                <th scope="row" className="py-2 pr-3 text-left font-semibold">
                  <Link href={design.published ? `/desain/${design.slug}` : `/admin/desain/${design.slug}`}
                    className="break-words text-olive-800 hover:underline focus-visible:outline-2 focus-visible:outline-olive-700">
                    {design.name}
                  </Link>
                  {!design.published && <span className="ml-1 text-xs font-normal text-stone-500">(hidden)</span>}
                </th>
                <td className="px-2 py-2 text-right tabular-nums">{count.format(design.views)}</td>
                <td className="px-2 py-2 text-right tabular-nums">{count.format(design.previews)}</td>
                <td className="px-2 py-2 text-right tabular-nums">{count.format(design.checkoutVisitors)}</td>
                <td className="px-2 py-2 text-right tabular-nums">{count.format(design.paid)}</td>
                <td className="px-2 py-2 text-right tabular-nums">{formatRupiah(design.revenue)}</td>
                <td className="py-2 pl-3">
                  <DailyBars days={days} values={design.daily.map((day) => day.views)} max={max} label={`${design.name} detail visitors`}
                    describe={(i) => `${days[i]}: ${count.format(design.daily[i].views)} detail · ${count.format(design.daily[i].previews)} preview`} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default function SellerAnalytics({ report, orderFilters }: {
  report: Report;
  orderFilters: { q?: string; paket?: string; status?: string };
}) {
  const { periods, sales, previousSales, checkouts, previousCheckouts, traffic, previousTraffic, costs } = report;
  const selectedMonth = labelMonth(periods.selected.month);
  const previousMonth = labelMonth(periods.previous.month);
  const comparison = (value: string) => `${value} in ${previousMonth}`;
  const { refunds, fees, operations } = costs;
  const completeCosts = refunds !== null && fees !== null && operations !== null;
  const platformFees = report.channels.reduce((sum, row) => sum + row.fees, 0);
  const profit = completeCosts ? formatRupiah(sales.revenue - refunds - fees - operations - platformFees) : "Not available";

  return (
    <section aria-labelledby="analytics-heading" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="analytics-heading" className="text-lg font-semibold text-ink">Monthly overview</h2>
          <p className="text-sm text-stone-600">{selectedMonth}{periods.selected.month === periods.current.month && " to date"} | Asia/Jakarta</p>
        </div>
        <Form action="/admin" className="flex flex-wrap items-end gap-2">
          {Object.entries(orderFilters).map(([key, value]) => value && <input type="hidden" key={key} name={key} value={value} />)}
          <label className="text-xs font-medium text-stone-600">
            Report month
            <input key={periods.selected.month} name="bulan" type="month" defaultValue={periods.selected.month}
              max={periods.current.month} min="2000-01" required className="input mt-1 block" />
          </label>
          <button type="submit" className="btn-secondary">Apply</button>
        </Form>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <RevenueCard lifetime={report.lifetimeChannels} monthly={report.channels} monthLabel={selectedMonth} />
        <Metric label="Paid orders" value={count.format(sales.orders)} detail={comparison(count.format(previousSales.orders))} />
        <Metric label="Showcase visitors" value={count.format(traffic.visitors)}
          detail={`${comparison(count.format(previousTraffic.visitors))} · ${count.format(report.lifetimeTraffic)} since tracking began`} />
        <Metric label="Average order value" value={average(sales)} detail={comparison(average(previousSales))} />
        <Metric label="Website checkouts paid" value={ratio(checkouts.paid, checkouts.started)}
          detail={`${count.format(checkouts.paid)} of ${count.format(checkouts.started)} started · ${comparison(ratio(previousCheckouts.paid, previousCheckouts.started))}`} />
        <Metric label="Estimated profit" value={profit} detail={completeCosts ? "After refunds, payment fees and operating costs" : "Add the month’s refunds, fees and operating costs"} />
      </div>

      <div className="grid items-start gap-3 lg:grid-cols-2">
        <MonthComparison report={report} />
        <section className="card p-4" aria-labelledby="top-designs">
          <h3 id="top-designs" className="font-semibold text-ink">Top 5 designs</h3>
          <p className="mt-1 text-xs text-stone-600">Ranked by paid orders, then preview visitors.</p>
          {report.designs.length === 0 ? <p className="mt-4 text-sm text-stone-600">No visits or paid orders for this month yet.</p> : (
            <ol className="mt-2 divide-y divide-stone-100">
              {report.designs.map((design, i) => (
                <li key={design.slug}>
                  <Link href={design.published ? `/desain/${design.slug}` : `/admin/desain/${design.slug}`}
                    className="flex items-center gap-3 rounded-md px-1 py-3 hover:bg-olive-50 focus-visible:outline-2 focus-visible:outline-olive-700">
                    <span className="w-5 shrink-0 text-center text-sm text-stone-500">{i + 1}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block break-words text-sm font-semibold text-olive-800">{design.name}</span>
                      <span className="mt-0.5 block text-xs text-stone-600">
                        {count.format(design.views)} detail visitors · {count.format(design.previews)} preview visitors · {count.format(design.checkoutVisitors)} checkout visitors
                      </span>
                    </span>
                    <span className="shrink-0 text-right text-xs text-stone-600">
                      <span className="block font-semibold text-ink">{count.format(design.paid)} paid</span>
                      {formatRupiah(design.revenue)}
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section className="card p-4" aria-labelledby="package-summary">
          <h3 id="package-summary" className="font-semibold text-ink">Package performance</h3>
          <StatsList stats={report.packages.map((pkg) => [pkg.name, `${count.format(pkg.orders)} paid · ${formatRupiah(pkg.revenue)}`] as const)} />
        </section>

        <section className="card p-4" aria-labelledby="guest-analytics">
          <h3 id="guest-analytics" className="font-semibold text-ink">Guest engagement</h3>
          <StatsList stats={[
            ["Invitation links marked as sent", count.format(report.guest.sent)],
            ["Unique invitation links opened", count.format(report.guest.uniqueOpened)],
            ["Guest RSVPs recorded", count.format(report.guest.rsvp)],
            ["RSVP rate among opened links", ratio(report.guest.repliedAmongOpened, report.guest.uniqueOpened)],
            ["Events visited", count.format(report.guest.events)],
            ["Photos currently stored", count.format(report.guest.photos)],
          ]} />
          <p className="text-xs text-stone-600">One link may represent more than one guest.</p>
        </section>

        <section className="card p-4 lg:col-span-2" aria-labelledby="monthly-ledger">
          <h3 id="monthly-ledger" className="font-semibold text-ink">Sales and costs</h3>
          <StatsList stats={[
            ["Sales before website discounts", formatRupiah(sales.gross)],
            ["Website discounts", formatRupiah(sales.discounts)],
            ["Platform fees on manual orders", formatRupiah(platformFees)],
            [`Paid revenue in ${selectedMonth}`, formatRupiah(sales.revenue)],
            [`Paid revenue in ${previousMonth}`, formatRupiah(previousSales.revenue)],
          ]} />
          <SalesCostsForm key={periods.selected.month} month={periods.selected.month} costs={costs} />
        </section>

        <DailyVisitors report={report} />
        <AllDesigns report={report} />
      </div>
    </section>
  );
}
