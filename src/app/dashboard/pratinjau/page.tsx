import { getDb } from "@/lib/db";
import { currentLocale, requireClientEvent } from "@/lib/auth";
import { dashT } from "@/lib/i18n/dash";
import { listGuests } from "@/lib/services";
import { salutation } from "@/lib/format";
import DevicePreview from "@/components/dashboard/DevicePreview";

export async function generateMetadata() {
  return { title: dashT(await currentLocale()).metaTitle.preview };
}

export default async function Pratinjau() {
  const { user, event } = await requireClientEvent();
  const t = dashT(user.locale ?? "id");
  const guests = (await listGuests(await getDb(), event.id)).map((g) => ({ id: g.id, label: salutation(g.recipient_name, g.pax, g.custom_salutation, event.invitation_locale) }));
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-ink">{t.preview.title}</h1>
        <p className="text-sm text-stone-600">{t.preview.subtitle}</p>
      </div>
      <DevicePreview eventId={event.id} guests={guests} />
    </div>
  );
}
