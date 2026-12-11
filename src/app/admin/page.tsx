import Link from "next/link";
import { getDb } from "@/lib/db";
import { adminStats, listOrders, monthlyUsage } from "@/lib/services";
import UsageCard from "@/components/admin/UsageCard";
import { eventStatus, formatTanggal } from "@/lib/format";
import { PackageBadge, PaymentBadge, StatusBadge } from "@/components/admin/Badges";

export const metadata = { title: "Pesanan — Area Penjual" };

export default async function AdminHome({ searchParams }: { searchParams: Promise<{ q?: string; paket?: string; status?: string }> }) {
  const sp = await searchParams;
  const db = await getDb();
  const stats = await adminStats(db);
  const usage = await monthlyUsage(db);
  const rows = await listOrders(db, { q: sp.q?.trim(), pkg: sp.paket, status: sp.status });
  const filtered = !!(sp.q || sp.paket || sp.status);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-olive-600">Area Penjual</p>
          <h1 className="text-2xl font-bold text-ink">Pesanan &amp; client</h1>
        </div>
        <Link href="/admin/pesanan/baru" className="btn-primary">+ Buat pesanan</Link>
      </div>

      <section aria-label="Ringkasan" className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          ["Client", stats.clients, "akun pasangan"],
          ["Acara aktif", stats.active, "masih bisa dibuka tamu"],
          ["Segera berakhir", stats.soon, "≤ 7 hari lagi"],
          ["Kedaluwarsa", stats.expired, "masa aktif habis"],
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
          <label htmlFor="q" className="label">Cari</label>
          <input id="q" name="q" defaultValue={sp.q} placeholder="Nama pasangan atau email client" className="input" />
        </div>
        <div>
          <label htmlFor="paket" className="label">Paket</label>
          <select id="paket" name="paket" defaultValue={sp.paket ?? ""} className="input">
            <option value="">Semua</option>
            <option value="klasik">Klasik</option>
            <option value="potret">Potret</option>
          </select>
        </div>
        <div>
          <label htmlFor="status" className="label">Status</label>
          <select id="status" name="status" defaultValue={sp.status ?? ""} className="input">
            <option value="">Semua</option>
            <option value="aktif">Aktif</option>
            <option value="segera">Segera berakhir</option>
            <option value="kedaluwarsa">Kedaluwarsa</option>
            <option value="belum-bayar">Belum bayar</option>
          </select>
        </div>
        <button className="btn-secondary">Terapkan</button>
        {filtered && <Link href="/admin" className="btn text-stone-600">Reset</Link>}
      </form>

      {rows.length === 0 ? (
        <div className="card p-10 text-center">
          <p className="font-semibold text-ink">{filtered ? "Tidak ada pesanan yang cocok." : "Belum ada pesanan."}</p>
          <p className="mt-1 text-sm text-stone-600">{filtered ? "Ubah kata kunci atau filter." : "Mulai dengan membuat pesanan pertama untuk client Anda."}</p>
          {!filtered && <Link href="/admin/pesanan/baru" className="btn-primary mt-4">Buat pesanan pertama</Link>}
        </div>
      ) : (
        <>
          {/* Tabel untuk layar lebar */}
          <div className="card hidden overflow-hidden lg:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-stone-100 text-xs uppercase tracking-wide text-stone-500">
                <tr>
                  <th className="px-4 py-3">Pasangan</th>
                  <th className="px-4 py-3">Akun client</th>
                  <th className="px-4 py-3">Paket</th>
                  <th className="px-4 py-3">Link</th>
                  <th className="px-4 py-3">Tanggal acara</th>
                  <th className="px-4 py-3">Berakhir</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3"><span className="sr-only">Tindakan</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {rows.map((r) => (
                  <tr key={r.id} className="hover:bg-olive-50/50">
                    <td className="px-4 py-3 font-semibold text-ink">{r.couple_label}</td>
                    <td className="px-4 py-3 text-stone-600">{r.client_email}</td>
                    <td className="px-4 py-3"><PackageBadge code={r.package_code} /></td>
                    <td className="px-4 py-3 tabular-nums">{r.used}/{r.link_quota}</td>
                    <td className="px-4 py-3">{formatTanggal(r.event_date, false)}</td>
                    <td className="px-4 py-3">{formatTanggal(r.active_until, false)}</td>
                    <td className="px-4 py-3"><div className="flex flex-wrap gap-1"><StatusBadge status={eventStatus(r.active_until)} /><PaymentBadge status={r.payment_status} /></div></td>
                    <td className="px-4 py-3 text-right"><Link href={`/admin/pesanan/${r.id}`} className="btn-secondary btn-sm">Kelola</Link></td>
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
                  <div><dt className="text-stone-500">Link</dt><dd className="font-semibold tabular-nums">{r.used}/{r.link_quota}</dd></div>
                  <div><dt className="text-stone-500">Acara</dt><dd className="font-semibold">{formatTanggal(r.event_date, false)}</dd></div>
                  <div><dt className="text-stone-500">Berakhir</dt><dd className="font-semibold">{formatTanggal(r.active_until, false)}</dd></div>
                </dl>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1"><StatusBadge status={eventStatus(r.active_until)} /><PaymentBadge status={r.payment_status} /></div>
                  <Link href={`/admin/pesanan/${r.id}`} className="btn-primary btn-sm">Kelola</Link>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
