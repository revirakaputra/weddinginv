const WIB_MONTH = (iso: string) =>
  new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "Asia/Jakarta" }).format(new Date(iso));

export default function UsageCard({ usage }: { usage: { since: string; opened: number; rsvp: number; events: number; photos: number } }) {
  return (
    <section aria-labelledby="pemakaian" className="card space-y-3 p-4">
      <h2 id="pemakaian" className="text-sm font-semibold text-ink">
        Invitation activity <span className="font-normal text-stone-500">({WIB_MONTH(usage.since)})</span>
      </h2>

      <dl className="grid grid-cols-2 gap-3 text-sm md:grid-cols-4">
        <div>
          <dt className="text-xs text-stone-500">Invitations opened by guests</dt>
          <dd className="text-2xl font-bold text-olive-700">{usage.opened.toLocaleString("en-US")}</dd>
        </div>
        <div>
          <dt className="text-xs text-stone-500">Guest RSVPs</dt>
          <dd className="text-2xl font-bold text-olive-700">{usage.rsvp.toLocaleString("en-US")}</dd>
        </div>
        <div>
          <dt className="text-xs text-stone-500">Events visited</dt>
          <dd className="text-2xl font-bold text-olive-700">{usage.events.toLocaleString("en-US")}</dd>
        </div>
        <div>
          <dt className="text-xs text-stone-500">Photos stored</dt>
          <dd className="text-2xl font-bold text-olive-700">{usage.photos.toLocaleString("en-US")}</dd>
        </div>
      </dl>
    </section>
  );
}
