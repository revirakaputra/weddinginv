import { getDb } from "@/lib/db";
import { requireClientEvent } from "@/lib/auth";
import { listGuests } from "@/lib/services";
import { salutation } from "@/lib/format";
import DevicePreview from "@/components/dashboard/DevicePreview";

export const metadata = { title: "Pratinjau — Undangan Saya" };

export default async function Pratinjau() {
  const { event } = await requireClientEvent();
  const guests = (await listGuests(await getDb(), event.id)).map((g) => ({ id: g.id, label: salutation(g.recipient_name, g.pax, g.custom_salutation) }));
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-ink">Pratinjau</h1>
        <p className="text-sm text-stone-600">Tampilan sama persis dengan halaman tamu. Membuka pratinjau dan mencoba tombol tidak mengunci link dan tidak menyimpan RSVP.</p>
      </div>
      <DevicePreview eventId={event.id} guests={guests} />
    </div>
  );
}
