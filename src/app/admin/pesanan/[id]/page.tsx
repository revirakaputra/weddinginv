import Link from "next/link";
import { notFound } from "next/navigation";
import { getDb } from "@/lib/db";
import { getEvent, listGuests, listPackages } from "@/lib/services";
import { eventStatus, formatJam, formatRupiah, formatTanggal, tzAbbr } from "@/lib/format";
import { PackageBadge, PaymentBadge, StatusBadge } from "@/components/admin/Badges";
import { OrderConfigForm, AccessLinkForm } from "./Forms";

export const metadata = { title: "Detail pesanan — Area Penjual" };

export default async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = await getDb();
  const ev = await getEvent(db, id);
  if (!ev) notFound();
  const owner = (await db.get<{ email: string; name: string; has_pw: number }>("SELECT email, name, password_hash IS NOT NULL AS has_pw FROM users WHERE id = ?", ev.owner_user_id))!;
  const guests = await listGuests(db, id);
  const packages = (await listPackages(db)).map((p) => ({ code: p.code, name: p.name }));
  const count = (f: (g: (typeof guests)[number]) => boolean) => guests.filter(f).length;

  return (
    <div className="space-y-6">
      <Link href="/admin" className="text-sm text-olive-700 hover:underline">← Kembali ke pesanan</Link>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-olive-600">Detail pesanan</p>
          <h1 className="text-2xl font-bold text-ink">{ev.couple_label}</h1>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <PackageBadge code={ev.package_code} />
            <StatusBadge status={eventStatus(ev.active_until)} />
            <PaymentBadge status={ev.payment_status} />
          </div>
        </div>
        <a href={`/pratinjau/acara/${ev.id}`} target="_blank" className="btn-secondary">Pratinjau undangan ↗</a>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <section className="card p-5">
          <h2 className="font-bold text-ink">Paket, kuota &amp; masa aktif</h2>
          <p className="mb-4 text-sm text-stone-600">
            Harga saat dipesan: {formatRupiah(ev.price_idr)} · Berakhir: <strong>{formatTanggal(ev.active_until)}</strong>
          </p>
          <OrderConfigForm eventId={ev.id} packages={packages} pkg={ev.package_code} quota={ev.link_quota} used={guests.length} activeUntil={ev.active_until} payment={ev.payment_status} />
        </section>

        <div className="space-y-6">
          <section className="card p-5">
            <h2 className="font-bold text-ink">Akun client</h2>
            <p className="mt-1 text-sm">{owner.email}</p>
            <p className="text-xs text-stone-500">{owner.has_pw ? "Sudah membuat kata sandi." : "Belum pernah masuk / belum membuat kata sandi."}</p>
            <AccessLinkForm eventId={ev.id} />
          </section>

          <section className="card p-5">
            <h2 className="font-bold text-ink">Ringkasan acara</h2>
            <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
              <div><dt className="text-xs text-stone-500">Jadwal</dt><dd>{ev.event_date ? `${formatTanggal(ev.event_date)}, ${formatJam(ev.event_time)} ${tzAbbr(ev.timezone)}` : "Belum diisi"}</dd></div>
              <div><dt className="text-xs text-stone-500">Tempat</dt><dd>{ev.venue_name || "Belum diisi"}</dd></div>
              <div><dt className="text-xs text-stone-500">Link terpakai</dt><dd className="font-semibold">{guests.length} dari {ev.link_quota}</dd></div>
              <div><dt className="text-xs text-stone-500">Sudah dikirim</dt><dd>{count((g) => !!g.sent_at)}</dd></div>
              <div><dt className="text-xs text-stone-500">Hadir / Tidak</dt><dd>{count((g) => g.rsvp === "hadir")} / {count((g) => g.rsvp === "tidak")} undangan</dd></div>
              <div><dt className="text-xs text-stone-500">Foto sampul</dt><dd>{ev.photo_path ? "Sudah diunggah" : "Belum ada"}</dd></div>
            </dl>
            <p className="mt-3 text-xs text-stone-500">Data tamu dikelola oleh client. Pratinjau tidak mengaktifkan atau mengunci link tamu.</p>
          </section>
        </div>
      </div>
    </div>
  );
}
