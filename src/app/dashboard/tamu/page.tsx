import { getDb } from "@/lib/db";
import { requireClientEvent } from "@/lib/auth";
import { listGuests } from "@/lib/services";
import { eventStatus, salutation } from "@/lib/format";
import { appUrl } from "@/lib/util";
import AddGuests from "@/components/dashboard/AddGuests";
import GuestList, { type GuestItem } from "@/components/dashboard/GuestList";
import AutoRefresh from "@/components/dashboard/AutoRefresh";

export const metadata = { title: "Daftar Tamu — Undangan Saya" };

export default async function DaftarTamu() {
  const { event } = await requireClientEvent();
  const guests = await listGuests(await getDb(), event.id);
  const used = guests.length;
  const left = event.link_quota - used;
  const items: GuestItem[] = guests.map((g) => ({
    id: g.id,
    name: g.recipient_name,
    pax: g.pax,
    customSalutation: g.custom_salutation,
    salutation: salutation(g.recipient_name, g.pax, g.custom_salutation),
    url: `${appUrl()}/u/${g.token}`,
    sent: !!g.sent_at,
    activated: !!g.active_session_id,
    rsvp: g.rsvp,
    rsvpSource: g.rsvp_source,
    help: !!g.help_requested_at,
  }));
  const pct = Math.min(100, Math.round((used / event.link_quota) * 100));
  const count = (f: (g: GuestItem) => boolean) => items.filter(f).length;

  return (
    <div className="space-y-5">
      <AutoRefresh seconds={20} />
      <div>
        <h1 className="text-2xl font-bold text-ink">Daftar Tamu</h1>
        <p className="text-sm text-stone-600">Satu link untuk satu penerima. Undangan keluarga berisi 4 orang tetap memakai 1 link.</p>
      </div>

      <section className="card p-4" aria-label="Kuota link">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-lg font-bold text-ink">{used} dari {event.link_quota} link digunakan</p>
          <p className="text-sm text-stone-600">Sisa {left} link</p>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-stone-100" role="progressbar" aria-valuenow={used} aria-valuemin={0} aria-valuemax={event.link_quota} aria-label="Pemakaian kuota link">
          <div className={`h-full ${left === 0 ? "bg-amber-500" : "bg-olive-500"}`} style={{ width: `${pct}%` }} />
        </div>
        <dl className="mt-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
          <div><dt className="text-xs text-stone-500">Sudah dikirim</dt><dd className="font-semibold">{count((g) => g.sent)}</dd></div>
          <div><dt className="text-xs text-stone-500">Hadir</dt><dd className="font-semibold">{count((g) => g.rsvp === "hadir")} undangan</dd></div>
          <div><dt className="text-xs text-stone-500">Tidak hadir</dt><dd className="font-semibold">{count((g) => g.rsvp === "tidak")} undangan</dd></div>
          <div><dt className="text-xs text-stone-500">Belum merespons</dt><dd className="font-semibold">{count((g) => g.rsvp === "belum")} undangan</dd></div>
        </dl>
      </section>

      {eventStatus(event.active_until) === "kedaluwarsa" && (
        <p role="alert" className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">Masa aktif undangan sudah berakhir. Tamu tidak bisa lagi membuka undangan atau mengirim RSVP.</p>
      )}

      <AddGuests left={left} empty={items.length === 0} />
      <GuestList items={items} couple={event.couple_label} />
    </div>
  );
}
