import Link from "next/link";
import { getDb } from "@/lib/db";
import { adminStats, listOrders, monthlyUsage } from "@/lib/services";
import UsageCard from "@/components/admin/UsageCard";
import { eventStatus, formatTanggal } from "@/lib/format";
import { PackageBadge, StatusBadge } from "@/components/admin/Badges";
import { formatRupiah } from "@/lib/format";

export const metadata = { title: "Dashboard — Seller Area" };

export default async function AdminHome({ searchParams }: { searchParams: Promise<{ q?: string; paket?: string; status?: string }> }) {
  const sp = await searchParams;
  const db = await getDb();
  const stats = await adminStats(db);
  const usage = await monthlyUsage(db);
  const rows = await listOrders(db, { q: sp.q?.trim(), pkg: sp.paket, status: sp.status });
  const filtered = !!(sp.q || sp.paket || sp.status);
  const sales = (await db.get<{ n: number; total: number | null; month: number | null }>(
    "SELECT COUNT(*) AS n, SUM(amount_idr) AS total, SUM(CASE WHEN paid_at >= ? THEN amount_idr ELSE 0 END) AS month FROM checkouts WHERE status = 'paid'",
    new Date(Date.now() - 30 * 86400000).toISOString(),
  ))!;
  const emailIssues = new Set((await db.all<{ event_id: string }>("SELECT event_id FROM checkouts WHERE status = 'paid' AND email_sent_at IS NULL")).map((r) => r.event_id));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-olive-600">Seller Area</p>
          <h1 className="text-2xl font-bold text-ink">Dashboard &amp; clients</h1>
          <p className="text-sm text-stone-600">Clients are created automatically when they pay in the store.</p>
        </div>
      </div>

      <section aria-label="Sales" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="card p-4"><p className="text-xs font-medium text-stone-500">Paid orders</p><p className="mt-1 text-3xl font-bold text-olive-700">{sales.n}</p></div>
        <div className="card p-4"><p className="text-xs font-medium text-stone-500">Revenue (all time)</p><p className="mt-1 text-2xl font-bold text-olive-700">{formatRupiah(sales.total ?? 0)}</p></div>
        <div className="card p-4"><p className="text-xs font-medium text-stone-500">Revenue (last 30 days)</p><p className="mt-1 text-2xl font-bold text-olive-700">{formatRupiah(sales.month ?? 0)}</p></div>
      </section>

      <section aria-label="Summary" className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          ["Clients", stats.clients, "couple accounts"],
          ["Active events", stats.active, "guests can still open"],
          ["Ending soon", stats.soon, "≤ 7 days left"],
          ["Expired", stats.expired, "active period ended"],
        ].map(([label, n, hint]) => (
          <div key={label as string} className="card p-4">
            <p className="text-xs font-medium text-stone-500">{label}</p>
            <p className="mt-1 text-3xl font-bold text-olive-700">{n}</p>
            <p className="text-xs text-stone-500">{hint}</p>
          </div>
        ))}
      </section>

      <UsageCard usage={usage} />

      <form className="card flex flex-wrap items-end gap-3 p-3" role="search">
        <div className="min-w-48 flex-1">
          <label htmlFor="q" className="label">Search</label>
          <input id="q" name="q" defaultValue={sp.q} placeholder="Couple name or client email" className="input" />
        </div>
        <div>
          <label htmlFor="paket" className="label">Package</label>
          <select id="paket" name="paket" defaultValue={sp.paket ?? ""} className="input">
            <option value="">All</option>
            <option value="klasik">Classic</option>
            <option value="potret">Portrait</option>
          </select>
        </div>
        <div>
          <label htmlFor="status" className="label">Status</label>
          <select id="status" name="status" defaultValue={sp.status ?? ""} className="input">
            <option value="">All</option>
            <option value="aktif">Active</option>
            <option value="segera">Ending soon</option>
            <option value="kedaluwarsa">Expired</option>
          </select>
        </div>
        <button className="btn-secondary">Apply</button>
        {filtered && <Link href="/admin" className="btn text-stone-600">Reset</Link>}
      </form>

      {rows.length === 0 ? (
        <div className="card p-10 text-center">
          <p className="font-semibold text-ink">{filtered ? "No matching orders." : "No orders yet."}</p>
          <p className="mt-1 text-sm text-stone-600">{filtered ? "Try a different keyword or filter." : "New clients appear here automatically after they pay in the store."}</p>
        </div>
      ) : (
        <>
          {/* Tabel untuk layar lebar */}
          <div className="card hidden overflow-hidden lg:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-stone-100 text-xs uppercase tracking-wide text-stone-500">
                <tr>
                  <th className="px-4 py-3">Couple</th>
                  <th className="px-4 py-3">Client account</th>
                  <th className="px-4 py-3">Package</th>
                  <th className="px-4 py-3">Links</th>
                  <th className="px-4 py-3">Event date</th>
                  <th className="px-4 py-3">Ends</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {rows.map((r) => (
                  <tr key={r.id} className="hover:bg-olive-50/50">
                    <td className="px-4 py-3 font-semibold text-ink">{r.couple_label}</td>
                    <td className="px-4 py-3 text-stone-600">{r.client_email}</td>
                    <td className="px-4 py-3"><PackageBadge code={r.package_code} /></td>
                    <td className="px-4 py-3 tabular-nums">{r.used}/{r.link_quota}</td>
                    <td className="px-4 py-3">{formatTanggal(r.event_date, false, "en")}</td>
                    <td className="px-4 py-3">{formatTanggal(r.active_until, false, "en")}</td>
                    <td className="px-4 py-3"><div className="flex flex-wrap gap-1"><StatusBadge status={eventStatus(r.active_until)} />{emailIssues.has(r.id) && <span className="badge bg-amber-100 text-amber-800">Email not sent</span>}</div></td>
                    <td className="px-4 py-3 text-right"><Link href={`/admin/pesanan/${r.id}`} className="btn-secondary btn-sm">Manage</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {/* Kartu untuk HP/tablet */}
          <ul className="grid gap-3 md:grid-cols-2 lg:hidden">
            {rows.map((r) => (
              <li key={r.id} className="card p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-ink">{r.couple_label}</p>
                    <p className="truncate text-xs text-stone-500">{r.client_email}</p>
                  </div>
                  <PackageBadge code={r.package_code} />
                </div>
                <dl className="mt-3 grid grid-cols-3 gap-2 text-xs">
                  <div><dt className="text-stone-500">Links</dt><dd className="font-semibold tabular-nums">{r.used}/{r.link_quota}</dd></div>
                  <div><dt className="text-stone-500">Event</dt><dd className="font-semibold">{formatTanggal(r.event_date, false, "en")}</dd></div>
                  <div><dt className="text-stone-500">Ends</dt><dd className="font-semibold">{formatTanggal(r.active_until, false, "en")}</dd></div>
                </dl>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1"><StatusBadge status={eventStatus(r.active_until)} />{emailIssues.has(r.id) && <span className="badge bg-amber-100 text-amber-800">Email not sent</span>}</div>
                  <Link href={`/admin/pesanan/${r.id}`} className="btn-primary btn-sm">Manage</Link>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
