import { estimateUsage } from "@/lib/usage";

const WIB_MONTH = (iso: string) =>
  new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "Asia/Jakarta" }).format(new Date(iso));

const tone = {
  aman: { bar: "bg-olive-600", text: "text-olive-700", label: "OK" },
  waspada: { bar: "bg-amber-500", text: "text-amber-700", label: "Warning — prepare to upgrade" },
  kritis: { bar: "bg-red-600", text: "text-red-700", label: "Almost used up — upgrade now" },
} as const;

/** Kartu pemantauan bulan berjalan untuk penjual. Semua angka hosting adalah perkiraan. */
export default function UsageCard({ usage }: { usage: { since: string; opened: number; rsvp: number; events: number; photos: number } }) {
  const est = estimateUsage(usage.opened, usage.photos);
  const t = tone[est.level];
  return (
    <section aria-labelledby="pemakaian" className="card space-y-3 p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="pemakaian" className="text-sm font-semibold text-ink">
          Usage this month <span className="font-normal text-stone-500">({WIB_MONTH(usage.since)})</span>
        </h2>
        <a href="https://app.netlify.com" target="_blank" rel="noopener noreferrer" className="text-xs font-medium text-olive-700 underline underline-offset-2">
          Official figures in Netlify → Usage
        </a>
      </div>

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
          <dd className="text-xs text-stone-500">± {est.storageMb.toLocaleString("en-US")} MB of 10 GB free R2</dd>
        </div>
      </dl>

      <div>
        <div className="flex flex-wrap justify-between gap-2 text-xs">
          <span className="text-stone-600">
            Estimated Netlify credits: <b>±{est.credits.toLocaleString("en-US")}</b> of {est.budget} (after reserving for deploys)
          </span>
          <span className={`font-semibold ${t.text}`}>{t.label}</span>
        </div>
        <div className="mt-1 h-2 overflow-hidden rounded-full bg-stone-200" role="progressbar" aria-label="Estimated Netlify credit usage" aria-valuemin={0} aria-valuemax={100} aria-valuenow={est.pct}>
          <div className={`h-full ${t.bar}`} style={{ width: `${Math.max(est.pct, 1)}%` }} />
        </div>
        <p className="mt-1 text-xs text-stone-500">
          Free plan capacity ±{est.capacity.toLocaleString("en-US")} guest invitation opens per month. Estimate from app data only; repeat visits and extra deploys are not counted.
        </p>
      </div>
    </section>
  );
}
