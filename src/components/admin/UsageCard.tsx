import { estimateUsage } from "@/lib/usage";

const WIB_MONTH = (iso: string) =>
  new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "Asia/Jakarta" }).format(new Date(iso));

const tone = {
  aman: { bar: "bg-olive-600", text: "text-olive-700", label: "Aman" },
  waspada: { bar: "bg-amber-500", text: "text-amber-700", label: "Waspada — siapkan upgrade" },
  kritis: { bar: "bg-red-600", text: "text-red-700", label: "Hampir habis — upgrade sekarang" },
} as const;

/** Kartu pemantauan bulan berjalan untuk penjual. Semua angka hosting adalah perkiraan. */
export default function UsageCard({ usage }: { usage: { since: string; opened: number; rsvp: number; events: number; photos: number } }) {
  const est = estimateUsage(usage.opened, usage.photos);
  const t = tone[est.level];
  return (
    <section aria-labelledby="pemakaian" className="card space-y-3 p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="pemakaian" className="text-sm font-semibold text-ink">
          Pemakaian bulan ini <span className="font-normal text-stone-500">({WIB_MONTH(usage.since)})</span>
        </h2>
        <a href="https://app.netlify.com" target="_blank" rel="noopener noreferrer" className="text-xs font-medium text-olive-700 underline underline-offset-2">
          Angka resmi di Netlify → Usage
        </a>
      </div>

      <dl className="grid grid-cols-2 gap-3 text-sm md:grid-cols-4">
        <div>
          <dt className="text-xs text-stone-500">Undangan dibuka tamu</dt>
          <dd className="text-2xl font-bold text-olive-700">{usage.opened.toLocaleString("id-ID")}</dd>
        </div>
        <div>
          <dt className="text-xs text-stone-500">RSVP dari tamu</dt>
          <dd className="text-2xl font-bold text-olive-700">{usage.rsvp.toLocaleString("id-ID")}</dd>
        </div>
        <div>
          <dt className="text-xs text-stone-500">Acara yang dikunjungi</dt>
          <dd className="text-2xl font-bold text-olive-700">{usage.events.toLocaleString("id-ID")}</dd>
        </div>
        <div>
          <dt className="text-xs text-stone-500">Foto tersimpan</dt>
          <dd className="text-2xl font-bold text-olive-700">{usage.photos.toLocaleString("id-ID")}</dd>
          <dd className="text-xs text-stone-500">± {est.storageMb.toLocaleString("id-ID")} MB dari 10 GB R2 gratis</dd>
        </div>
      </dl>

      <div>
        <div className="flex flex-wrap justify-between gap-2 text-xs">
          <span className="text-stone-600">
            Perkiraan kredit Netlify: <b>±{est.credits.toLocaleString("id-ID")}</b> dari {est.budget} (setelah sisihkan deploy)
          </span>
          <span className={`font-semibold ${t.text}`}>{t.label}</span>
        </div>
        <div className="mt-1 h-2 overflow-hidden rounded-full bg-stone-200" role="progressbar" aria-label="Perkiraan pemakaian kredit Netlify" aria-valuemin={0} aria-valuemax={100} aria-valuenow={est.pct}>
          <div className={`h-full ${t.bar}`} style={{ width: `${Math.max(est.pct, 1)}%` }} />
        </div>
        <p className="mt-1 text-xs text-stone-500">
          Kapasitas paket gratis ±{est.capacity.toLocaleString("id-ID")} tamu membuka undangan per bulan. Hanya perkiraan dari data aplikasi; kunjungan ulang dan deploy tambahan tidak terhitung.
        </p>
      </div>
    </section>
  );
}
