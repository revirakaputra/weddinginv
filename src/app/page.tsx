// Beranda etalase: urutan bagian mengikuti brief; bagian tanpa isi nyata disembunyikan.
import Link from "next/link";
import { getDb } from "@/lib/db";
import { listPackages } from "@/lib/services";
import { getPromo } from "@/lib/store";
import { categoriesOf, categoryLabel, getStorefront, newArrivals, pick, publishedDesigns } from "@/lib/catalog";
import { storeLocale } from "@/lib/storeLocale";
import { STORE } from "@/lib/i18n/store";
import { SF } from "@/lib/i18n/storefront";
import { formatRupiah } from "@/lib/format";
import StoreHeader from "@/components/store/StoreHeader";
import StorefrontActivity from "@/components/store/StorefrontActivity";
import StoreFooter from "@/components/store/StoreFooter";
import PromoPopup from "@/components/store/PromoPopup";
import HeroCarousel, { type Slide } from "@/components/store/HeroCarousel";
import ProductCard from "@/components/store/ProductCard";
import DesignArt from "@/components/store/DesignArt";
import PhoneMockup from "@/components/store/PhoneMockup";
import Icon from "@/components/store/Icon";
import { supportHref } from "@/components/store/AnnouncementBar";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const t = SF[await storeLocale()];
  return { title: `${STORE[await storeLocale()].brand} — ${t.hero.title}`, description: t.hero.body };
}

function SectionHead({ id, title, link, linkLabel }: { id: string; title: string; link?: string; linkLabel?: string }) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4">
      <h2 id={id} className="font-serif text-3xl italic text-olive-800 sm:text-4xl">{title}</h2>
      {link && <Link href={link} className="shrink-0 text-sm font-semibold text-olive-700 hover:underline">{linkLabel} →</Link>}
    </div>
  );
}

/** Kartu produk: grid bila sedikit, baris geser horizontal bila banyak. */
function ProductRow({ items, locale, now }: { items: Awaited<ReturnType<typeof publishedDesigns>>; locale: "id" | "en"; now: number }) {
  if (items.length > 4) {
    return (
      <ul className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-3 [scrollbar-width:thin]">
        {items.map((d) => <li key={d.slug} className="w-[46%] shrink-0 snap-start sm:w-[31%] lg:w-[23%]"><ProductCard d={d} locale={locale} now={now} /></li>)}
      </ul>
    );
  }
  return (
    <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {items.map((d) => <li key={d.slug}><ProductCard d={d} locale={locale} now={now} /></li>)}
    </ul>
  );
}

export default async function Home() {
  const locale = await storeLocale();
  const t = SF[locale];
  const db = await getDb();
  const [designs, pkgs, promo, sf] = await Promise.all([publishedDesigns(db, locale), listPackages(db), getPromo(db), getStorefront(db)]);
  const now = Date.now();
  const bySlug = new Map(designs.map((d) => [d.slug, d]));
  const featured = (designs.some((d) => d.featured) ? designs.filter((d) => d.featured) : designs).slice(0, 12);
  const arrivals = newArrivals(designs, featured);
  const cats = categoriesOf(designs);
  const help = supportHref(sf.support);
  const pkgByCode = Object.fromEntries(pkgs.map((p) => [p.code, p]));

  // Slide hero: dari pengaturan penjual; bila belum ada, satu banner statis dari data nyata.
  const heroDesign = featured[0];
  const visualFor = (slug: string, image: string) => {
    if (image) return <img src={image} alt="" className="max-h-full w-auto rounded-2xl object-contain drop-shadow-xl" />;
    const d = bySlug.get(slug) ?? heroDesign;
    return d ? <PhoneMockup className="h-full"><DesignArt design={d} eager /></PhoneMockup> : null;
  };
  const slides: Slide[] = sf.banners.length
    ? sf.banners.map((b, k) => ({
        key: `b${k}`,
        label: pick(b.label, locale),
        title: pick(b.title, locale),
        body: pick(b.body, locale),
        cta: { href: b.ctaUrl || (b.design && bySlug.has(b.design) ? `/desain/${b.design}` : "/desain"), label: pick(b.cta, locale) || t.hero.cta },
        cta2: b.cta2Url && pick(b.cta2, locale) ? { href: b.cta2Url, label: pick(b.cta2, locale) } : undefined,
        visual: visualFor(b.design, b.image),
      }))
    : [{
        key: "default",
        label: t.hero.label,
        title: t.hero.title,
        body: t.hero.body,
        cta: { href: "/desain", label: t.hero.cta },
        cta2: heroDesign ? { href: heroDesign.demoUrl, label: t.hero.cta2 } : undefined,
        visual: visualFor("", ""),
      }];
  const benefits = help ? [...t.benefits, t.supportBenefit] : t.benefits;

  return (
    <div className="paper min-h-screen [&_p]:text-pretty" lang={locale}>
      <StorefrontActivity stage="showcase" />
      <StoreHeader locale={locale} />

      <main className="mx-auto max-w-7xl space-y-14 px-4 pb-4 pt-5 sm:pt-6">
        {/* Hero + keunggulan */}
        <div>
          <HeroCarousel slides={slides} labels={t.hero} />
          <ul className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-5" aria-label="Benefits">
            {benefits.map(([icon, title, body]) => (
              <li key={title} className="flex items-start gap-3 rounded-2xl border border-stone-200 bg-white/80 p-3 sm:p-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-olive-50 text-olive-700"><Icon name={icon} /></span>
                <span><span className="block text-sm font-semibold text-ink">{title}</span><span className="mt-0.5 hidden text-xs text-stone-600 sm:block">{body}</span></span>
              </li>
            ))}
          </ul>
        </div>

        {/* Belanja per koleksi */}
        {cats.length > 0 && (
          <section id="koleksi" aria-labelledby="koleksi-h" className="scroll-mt-24">
            <SectionHead id="koleksi-h" title={t.categories} />
            <ul className="-mx-4 flex gap-5 overflow-x-auto px-4 pb-2 sm:gap-8">
              {cats.map((c) => (
                <li key={c.key} className="shrink-0">
                  <Link href={`/desain?kategori=${encodeURIComponent(c.key)}`} className="group flex w-24 flex-col items-center text-center sm:w-28">
                    <span className="block h-24 w-24 overflow-hidden rounded-full border-2 border-gold-300 shadow-sm transition group-hover:border-olive-600 sm:h-28 sm:w-28">
                      <DesignArt design={c.sample} />
                    </span>
                    <span className="mt-2 text-sm font-semibold text-ink">{categoryLabel(c.key, locale)}</span>
                    <span className="text-xs text-stone-600">{t.designsCount(c.count)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Banner paket */}
        <section id="paket" aria-label={t.nav.packages} className="grid scroll-mt-24 gap-4 md:grid-cols-2">
          {pkgs.map((p) => {
            const b = t.pkgBanner[p.code];
            const compatible = designs.filter((d) => d.packages.includes(p.code));
            const sample = compatible[0];
            return (
              <article key={p.code} className={`grid min-h-56 grid-cols-[1fr_auto] items-center gap-4 overflow-hidden rounded-3xl p-6 sm:p-8 ${p.code === "potret" ? "bg-olive-800 text-ivory-50" : "border border-gold-300/70 bg-ivory-100"}`}>
                <div>
                  <p className={`text-xs font-semibold uppercase tracking-[0.3em] ${p.code === "potret" ? "text-gold-300" : "text-gold-700"}`}>{b.kicker}</p>
                  <h3 className={`mt-1 font-serif text-4xl italic ${p.code === "potret" ? "text-ivory-50" : "text-olive-800"}`}>{b.title}</h3>
                  <p className={`mt-2 max-w-xs text-sm ${p.code === "potret" ? "text-olive-100" : "text-stone-700"}`}>{b.body}</p>
                  <p className="mt-3 text-lg font-bold">{formatRupiah(p.price_idr)}</p>
                  {compatible.length > 0 && (
                    <Link href={`/desain?paket=${p.code}`} className={`mt-4 inline-flex rounded-full px-5 py-2 text-sm font-semibold ${p.code === "potret" ? "bg-gold-400 text-ink hover:bg-gold-300" : "bg-olive-700 text-white hover:bg-olive-800"}`}>{b.cta}</Link>
                  )}
                </div>
                <div className="w-24 sm:w-32" aria-hidden>
                  <PhoneMockup>
                    {p.code === "potret" ? (
                      <div className="flex h-full flex-col items-center justify-center gap-2 bg-ivory-50 p-2">
                        <img src="/showcase/couple.svg" alt="" loading="lazy" className="aspect-square w-[80%] rounded-full border-2 border-gold-300 object-cover" />
                        <span className="font-serif text-sm italic text-olive-800">Rani &amp; Arga</span>
                      </div>
                    ) : sample ? <DesignArt design={{ ...sample, theme: "klasik", thumbnail: null }} /> : null}
                  </PhoneMockup>
                </div>
              </article>
            );
          })}
        </section>

        {/* Desain unggulan */}
        {featured.length > 0 && (
          <section aria-labelledby="unggulan-h">
            <SectionHead id="unggulan-h" title={t.featured} link="/desain" linkLabel={t.viewAll} />
            <ProductRow items={featured} locale={locale} now={now} />
          </section>
        )}

        {/* Desain terbaru — hanya bila tidak mengulang unggulan */}
        {arrivals.length > 0 && (
          <section aria-labelledby="baru-h">
            <SectionHead id="baru-h" title={t.newArrivals} link="/desain?urut=newest" linkLabel={t.viewAll} />
            <ProductRow items={arrivals} locale={locale} now={now} />
          </section>
        )}

        {/* Jelajahi semua */}
        {designs.length > 0 && (
          <section className="flex flex-col items-center gap-4 rounded-3xl border border-gold-300/60 bg-ivory-100/70 px-6 py-10 text-center">
            <h2 className="font-serif text-3xl italic text-olive-800 sm:text-4xl">{t.explore}</h2>
            <p className="max-w-lg text-stone-700">{t.exploreBody(designs.length)}</p>
            <Link href="/desain" className="btn-primary rounded-full px-8 py-3">{t.nav.all}</Link>
          </section>
        )}

        {/* Cara kerja */}
        <section id="cara-kerja" aria-labelledby="cara-h" className="scroll-mt-24">
          <SectionHead id="cara-h" title={t.howTitle} />
          <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {t.how.map(([title, body], k) => (
              <li key={title} className="rounded-2xl border border-stone-200 bg-white/80 p-5">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-olive-600 font-semibold text-white">{k + 1}</span>
                <p className="mt-3 font-semibold text-ink">{title}</p>
                <p className="mt-1 text-sm text-stone-600">{body}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Perbandingan paket */}
        <section aria-labelledby="banding-h">
          <SectionHead id="banding-h" title={t.compareTitle} />
          <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white">
            <table className="w-full min-w-[32rem] text-left text-sm">
              <thead>
                <tr className="border-b border-stone-200">
                  <th scope="col" className="p-4 font-medium text-stone-600">{t.compare.feature}</th>
                  {pkgs.map((p) => (
                    <th key={p.code} scope="col" className="p-4">
                      <span className="block font-serif text-2xl italic text-olive-800">{t.pkgBanner[p.code].title}</span>
                      <span className="block text-lg font-bold text-ink">{formatRupiah(p.price_idr)}</span>
                      <span className="block text-xs font-normal text-stone-600">{STORE[locale].packages[p.code].desc}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                <tr>
                  <th scope="row" className="p-4 font-medium text-ink">{t.compare.photo}</th>
                  {pkgs.map((p) => <td key={p.code} className="p-4">{p.allows_photo ? <Icon name="check" className="h-5 w-5 text-olive-700" /> : <span className="text-stone-400">—</span>}</td>)}
                </tr>
                <tr>
                  <th scope="row" className="p-4 font-medium text-ink">{t.compare.quota}</th>
                  {pkgs.map((p) => <td key={p.code} className="p-4 tabular-nums">{p.default_quota}</td>)}
                </tr>
                <tr>
                  <th scope="row" className="p-4 font-medium text-ink">{t.compare.active}</th>
                  {pkgs.map((p) => <td key={p.code} className="p-4">{t.compare.activeVal(p.default_active_days_after_event)}</td>)}
                </tr>
                {t.compare.common.map((f) => (
                  <tr key={f}>
                    <th scope="row" className="p-4 font-medium text-ink">{f}</th>
                    {pkgs.map((p) => <td key={p.code} className="p-4"><Icon name="check" className="h-5 w-5 text-olive-700" /></td>)}
                  </tr>
                ))}
                <tr>
                  <td />
                  {pkgs.map((p) => (
                    <td key={p.code} className="p-4">
                      {designs.some((d) => d.packages.includes(p.code)) && <Link href={`/desain?paket=${p.code}`} className="btn-secondary btn-sm">{t.compare.browse}</Link>}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" aria-labelledby="faq-h" className="mx-auto max-w-3xl scroll-mt-24">
          <SectionHead id="faq-h" title={t.faqTitle} />
          <div className="divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-white">
            {t.faq({ quota: pkgByCode.klasik?.default_quota ?? 10, days: pkgByCode.klasik?.default_active_days_after_event ?? 30, support: !!help }).map(([q, a]) => (
              <details key={q} className="group px-5 py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-ink [&::-webkit-details-marker]:hidden">
                  {q}
                  <span className="text-xl text-olive-700 transition group-open:rotate-45" aria-hidden>+</span>
                </summary>
                <p className="mt-2 text-sm leading-relaxed text-stone-700">{a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <StoreFooter locale={locale} />

      {promo.enabled && (
        <PromoPopup
          title={promo.title[locale]}
          body={promo.body[locale]}
          code={promo.code}
          cta={promo.cta[locale]}
          closeLabel={STORE[locale].close}
          copiedLabel={STORE[locale].copied}
          useLabel={STORE[locale].useCode}
          version={`${promo.title.id}|${promo.code}`.slice(0, 60)}
        />
      )}
    </div>
  );
}
