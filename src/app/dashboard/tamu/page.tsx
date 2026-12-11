import { getDb } from "@/lib/db";
import { currentLocale, requireClientEvent } from "@/lib/auth";
import { dashT } from "@/lib/i18n/dash";
import { listGuests, listWishes } from "@/lib/services";
import WishesManager from "@/components/dashboard/WishesManager";
import { parseExtras } from "@/lib/extras";
import { eventStatus, salutation } from "@/lib/format";
import { appUrl } from "@/lib/util";
import AddGuests from "@/components/dashboard/AddGuests";
import GuestList, { type GuestItem } from "@/components/dashboard/GuestList";
import AutoRefresh from "@/components/dashboard/AutoRefresh";

export async function generateMetadata() {
  return { title: dashT(await currentLocale()).metaTitle.guests };
}

export default async function DaftarTamu() {
  const { user, event } = await requireClientEvent();
  const t = dashT(user.locale ?? "id");
  const db = await getDb();
  const guests = await listGuests(db, event.id);
  const wishes = await listWishes(db, event.id, true);
  const used = guests.length;
  const left = event.link_quota - used;
  const items: GuestItem[] = guests.map((g) => ({
    id: g.id,
    name: g.recipient_name,
    pax: g.pax,
    customSalutation: g.custom_salutation,
    salutation: salutation(g.recipient_name, g.pax, g.custom_salutation, event.invitation_locale),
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
        <h1 className="text-2xl font-bold text-ink">{t.guests.title}</h1>
        <p className="text-sm text-stone-600">{t.guests.subtitle}</p>
      </div>

      <section className="card p-4" aria-label={t.guests.quotaAria}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-lg font-bold text-ink">{t.guests.usedOf(used, event.link_quota)}</p>
          <p className="text-sm text-stone-600">{t.guests.left(left)}</p>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-stone-100" role="progressbar" aria-valuenow={used} aria-valuemin={0} aria-valuemax={event.link_quota} aria-label={t.guests.quotaBar}>
          <div className={`h-full ${left === 0 ? "bg-amber-500" : "bg-olive-500"}`} style={{ width: `${pct}%` }} />
        </div>
        <dl className="mt-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
          <div><dt className="text-xs text-stone-500">{t.guests.sent}</dt><dd className="font-semibold">{count((g) => g.sent)}</dd></div>
          <div><dt className="text-xs text-stone-500">{t.guests.attending}</dt><dd className="font-semibold">{t.guests.invitations(count((g) => g.rsvp === "hadir"))}</dd></div>
          <div><dt className="text-xs text-stone-500">{t.guests.notAttending}</dt><dd className="font-semibold">{t.guests.invitations(count((g) => g.rsvp === "tidak"))}</dd></div>
          <div><dt className="text-xs text-stone-500">{t.guests.noReply}</dt><dd className="font-semibold">{t.guests.invitations(count((g) => g.rsvp === "belum"))}</dd></div>
        </dl>
      </section>

      {eventStatus(event.active_until) === "kedaluwarsa" && (
        <p role="alert" className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">{t.guests.expired}</p>
      )}

      <AddGuests left={left} empty={items.length === 0} invLocale={event.invitation_locale} />
      <GuestList items={items} couple={event.couple_label} invLocale={event.invitation_locale} />
      <WishesManager wishes={wishes} enabled={parseExtras(event.extras).wishesEnabled} />
    </div>
  );
}
