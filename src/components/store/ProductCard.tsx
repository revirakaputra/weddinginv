import Link from "next/link";
import { categoryLabel, type Design } from "@/lib/catalog";
import { formatRupiah, type Locale } from "@/lib/format";
import { SF } from "@/lib/i18n/storefront";
import DesignArt from "./DesignArt";
import IntroClip from "./IntroClip";

// Desain yang punya public/themes/<slug>/intro.mp4 (dibuat dengan scripts/rekam-intro.mjs; Panggung Cat Air dengan scripts/assets/panggung-intro.mjs).
const INTROS = new Set(["klasik", "burgundy", "tirai-beludru", "taman-pegunungan", "minangkabau", "sakura-fuji", "taman-kertas", "malam-lentera", "gapura-bali", "wayang-kulit", "panggung-cat-air"]);
const NEW_DAYS = 30;
export const isNew = (d: Design, now = Date.now()) => !!d.publishedAt && now - Date.parse(d.publishedAt) < NEW_DAYS * 86400000;

/** Contoh kartu: gambar dipasang di alas kertas, nama di bawahnya, lalu dua tindakan. */
export default function ProductCard({ d, locale, now }: { d: Design; locale: Locale; now: number }) {
  const t = SF[locale];
  const intro = INTROS.has(d.slug) && d.slug === d.theme && !d.style;
  const alt = intro ? undefined : d.gallery[0];
  const tags = [isNew(d, now) && t.badgeNew, d.featured && t.badgeFeatured].filter(Boolean) as string[];
  return (
    <article className="group flex h-full flex-col">
      <div className="sf-plate">
        <div className="relative isolate aspect-[4/5] overflow-hidden bg-ivory-100">
          {intro && <IntroClip src={`/themes/${d.slug}/intro.mp4`} pauseLabel={t.pauseIntro(d.name)} playLabel={t.playIntro(d.name)} />}
          <Link href={`/desain/${d.slug}`} className="block h-full" aria-label={d.name} tabIndex={-1}>
            <DesignArt design={d} className="transition duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.025]" />
            {alt && <img src={alt} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover opacity-0 transition duration-500 group-hover:opacity-100" />}
          </Link>
        </div>
      </div>
      <div className="flex flex-1 flex-col items-center px-2 pt-5 text-center">
        <h3 className="sf-display text-[1.6rem] leading-tight">
          <Link href={`/desain/${d.slug}`} className="hover:underline">{d.name}</Link>
        </h3>
        <p className="mt-1 text-[13px] text-stone-600">
          {categoryLabel(d.category, locale)}
          {tags.map((tag) => <span key={tag}> · <span className="text-gold-700">{tag}</span></span>)}
        </p>
        <p className="mt-1 text-sm text-stone-700">{t.from} <span className="font-semibold text-ink">{formatRupiah(d.fromPrice)}</span></p>
        <div className="mt-auto flex flex-wrap items-center justify-center gap-x-5 gap-y-1 pt-3 text-sm font-semibold">
          <Link href={`/desain/${d.slug}`} className="text-olive-800 underline decoration-olive-800/25 hover:decoration-olive-800">{t.select}</Link>
          <a href={d.demoUrl} className="text-stone-600 hover:text-olive-800 hover:underline">{t.livePreview}</a>
        </div>
      </div>
    </article>
  );
}
