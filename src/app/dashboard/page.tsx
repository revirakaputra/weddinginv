import { getDb } from "@/lib/db";
import { requireClientEvent } from "@/lib/auth";
import { getPackage, usedLinks } from "@/lib/services";
import { formatTanggal, eventStatus } from "@/lib/format";
import { photoUrl } from "@/lib/view";
import EventForm from "@/components/dashboard/EventForm";
import PhotoManager from "@/components/dashboard/PhotoManager";
import { selectEventAction } from "./actions";

export const metadata = { title: "Acara Saya — Undangan Saya" };

export default async function AcaraSaya() {
  const { event, events } = await requireClientEvent();
  const db = await getDb();
  const pkg = (await getPackage(db, event.package_code))!;
  const status = eventStatus(event.active_until);
  const used = await usedLinks(db, event.id);

  return (
    <div className="space-y-5">
      {events.length > 1 && (
        <form action={selectEventAction} className="card flex flex-wrap items-end gap-2 p-3">
          <div className="flex-1">
            <label htmlFor="eventId" className="label">Pilih acara</label>
            <select id="eventId" name="eventId" defaultValue={event.id} className="input">
              {events.map((e) => <option key={e.id} value={e.id}>{e.couple_label}</option>)}
            </select>
          </div>
          <button className="btn-secondary">Buka</button>
        </form>
      )}

      <section className="card flex flex-wrap items-center gap-x-6 gap-y-2 p-4">
        <div>
          <p className="text-xs text-stone-500">Paket aktif</p>
          <p className="font-semibold text-olive-800">{pkg.name}</p>
        </div>
        <div>
          <p className="text-xs text-stone-500">Link</p>
          <p className="font-semibold">{used} dari {event.link_quota} digunakan</p>
        </div>
        <div>
          <p className="text-xs text-stone-500">Undangan aktif sampai</p>
          <p className={`font-semibold ${status === "kedaluwarsa" ? "text-red-700" : status === "segera" ? "text-amber-700" : ""}`}>
            {formatTanggal(event.active_until)}{status === "kedaluwarsa" ? " (berakhir)" : ""}
          </p>
        </div>
      </section>

      <div>
        <h1 className="text-2xl font-bold text-ink">Acara Saya</h1>
        <p className="text-sm text-stone-600">Perubahan di sini langsung berlaku untuk semua link tamu.</p>
      </div>

      {pkg.allows_photo ? (
        <PhotoManager url={photoUrl(event)} focusX={event.photo_focus_x} focusY={event.photo_focus_y} />
      ) : (
        <section className="card border-dashed p-4 text-sm text-stone-600">
          Paket Klasik menampilkan undangan berbasis tipografi dan ornamen floral tanpa foto. Ingin menambahkan foto sampul? Hubungi penjual untuk beralih ke Paket Potret.
        </section>
      )}

      <EventForm
        mapsKey={process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || ""}
        initial={{
          brideName: event.bride_name,
          groomName: event.groom_name,
          greeting: event.greeting,
          eventDate: event.event_date ?? "",
          eventTime: event.event_time ?? "",
          timezone: event.timezone,
          venueName: event.venue_name,
          address: event.address,
          mapsUrl: event.maps_url,
          lat: event.lat,
          lng: event.lng,
          helpWhatsapp: event.help_whatsapp,
        }}
      />
    </div>
  );
}
