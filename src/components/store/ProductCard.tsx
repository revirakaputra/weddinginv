import Link from "next/link";
import { categoryLabel, type Design } from "@/lib/catalog";
import { formatRupiah, type Locale } from "@/lib/format";
import { SF } from "@/lib/i18n/storefront";
import DesignArt from "./DesignArt";

const NEW_DAYS = 30;
export const isNew = (d: Design, now = Date.now()) => !!d.publishedAt && now - Date.parse(d.publishedAt) < NEW_DAYS * 86400000;

export default function ProductCard({ d, locale, now }: { d: Design; locale: Locale; now: number }) {
  const t = SF[locale];
  const alt = d.gallery[0];
  return (
    <article className="@container group flex h-full flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <Link href={`/desain/${d.slug}`} className="relative block aspect-[4/5] overflow-hidden bg-ivory-100" aria-label={d.name}>
        <DesignArt design={d} className="transition duration-500 group-hover:scale-[1.03]" />
        {alt && <img src={alt} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover opacity-0 transition duration-500 group-hover:opacity-100" />}
        <span className="absolute left-2 top-2 flex gap-1">
          {isNew(d, now) && <span className="rounded-full bg-olive-700 px-2 py-0.5 text-[0.65rem] font-semibold text-white">{t.badgeNew}</span>}
          {d.featured && <span className="rounded-full bg-gold-400 px-2 py-0.5 text-[0.65rem] font-semibold text-ink">{t.badgeFeatured}</span>}
        </span>
      </Link>
      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <p className="text-[0.7rem] font-medium uppercase tracking-wider text-gold-600">{categoryLabel(d.category, locale)}</p>
        <h3 className="mt-0.5 font-semibold leading-snug text-ink"><Link href={`/desain/${d.slug}`} className="hover:underline">{d.name}</Link></h3>
        <p className="mt-1 text-sm text-stone-600">{t.from} <span className="font-bold text-olive-700">{formatRupiah(d.fromPrice)}</span></p>
        <div className="mt-auto grid grid-cols-1 gap-1.5 pt-3 @[16rem]:grid-cols-2">
          <a href={d.demoUrl} className="btn-secondary btn-sm justify-center">{t.livePreview}</a>
          <Link href={`/desain/${d.slug}`} className="btn-primary btn-sm justify-center">{t.select}</Link>
        </div>
      </div>
    </article>
  );
}
