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
import HeroFan from "@/components/store/HeroFan";
import DesignCarousel from "@/components/store/DesignCarousel";
import Icon from "@/components/store/Icon";
import { supportHref } from "@/components/store/AnnouncementBar";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const t = SF[await storeLocale()];
  return { title: `${STORE[await storeLocale()].brand} — ${t.hero.title}`, description: t.hero.body };
}

function SectionHead({ id, title, link, linkLabel }: { id: string; title: string; link?: string; linkLabel?: string }) {
  return (
    <div className="mb-10 text-center">
      <span className="sf-sprig mb-4" aria-hidden />
      <h2 id={id} className="sf-display text-[2.4rem] sm:text-[3.25rem]">{title}</h2>
      {link && (
        <Link href={link} className="group/l mt-3 inline-flex items-center gap-1 text-sm font-semibold text-olive-700 hover:underline">
          {linkLabel}<Icon name="right" className="h-4 w-4 transition-transform group-hover/l:translate-x-0.5" />
        </Link>
      )}
    </div>
  );
}

/** Kartu produk: grid bila sedikit, baris geser horizontal bila banyak. */
function ProductRow({ items, locale, now }: { items: Awaited<ReturnType<typeof publishedDesigns>>; locale: "id" | "en"; now: number }) {
  if (items.length > 4) {
    return (
      <ul className="-mx-4 flex snap-x snap-mandatory gap-6 overflow-x-auto px-4 pb-10 pt-2 [scrollbar-width:thin] sm:gap-8">
        {items.map((d) => <li key={d.slug} className="w-[62%] shrink-0 snap-start sm:w-[36%] lg:w-[23%]"><ProductCard d={d} locale={locale} now={now} /></li>)}
      </ul>
    );
  }
  return (
    <ul className="grid grid-cols-2 gap-x-6 gap-y-12 sm:gap-x-8 lg:grid-cols-4">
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
    if (!slug) return <HeroFan designs={featured} />;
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
    <div className="storefront paper min-h-screen [&_p]:text-pretty" lang={locale}>
      <StorefrontActivity stage="showcase" />
      <StoreHeader locale={locale} />

      <main className="mx-auto max-w-7xl space-y-28 px-4 pb-8 sm:space-y-32 sm:px-6">
        {/* Hero + keunggulan */}
        <div>
          <HeroCarousel slides={slides} labels={t.hero} />
          <ul className="mx-auto mt-10 grid max-w-5xl gap-x-10 gap-y-8 text-center sm:grid-cols-2 lg:auto-cols-fr lg:grid-flow-col lg:grid-cols-none" aria-label="Benefits">
            {benefits.map(([icon, title, body]) => (
              <li key={title} className="flex flex-col items-center">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/70 text-gold-600 shadow-[0_10px_24px_-16px_rgba(74,52,30,0.5)]"><Icon name={icon} className="h-5 w-5" /></span>
                <span className="mt-3 font-semibold text-ink">{title}</span>
                <span className="mt-1 max-w-[28ch] text-sm leading-relaxed text-stone-600">{body}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Desain unggulan: carousel yang berjalan sendiri */}
        {featured.length > 0 && (
          <section aria-labelledby="unggulan-h">
            <SectionHead id="unggulan-h" title={t.featured} link="/desain" linkLabel={t.viewAll} />
            {featured.length > 2 ? <DesignCarousel items={featured} locale={locale} now={now} labels={t.hero} /> : <ProductRow items={featured} locale={locale} now={now} />}
          </section>
        )}

        {/* Belanja per koleksi: lingkaran lembut */}
        {cats.length > 0 && (
          <section id="koleksi" aria-labelledby="koleksi-h" className="scroll-mt-24">
            <SectionHead id="koleksi-h" title={t.categories} />
            <ul className="-mx-4 flex justify-start gap-8 overflow-x-auto px-4 pb-4 sm:justify-center sm:gap-12">
              {cats.map((c) => (
                <li key={c.key} className="shrink-0">
                  <Link href={`/desain?kategori=${encodeURIComponent(c.key)}`} className="group flex w-28 flex-col items-center text-center sm:w-36">
                    <span className="block aspect-square w-full overflow-hidden rounded-full shadow-[var(--sf-shadow)] ring-4 ring-white/80 transition duration-500 group-hover:-translate-y-1">
                      <DesignArt design={c.sample} className="transition duration-700 group-hover:scale-105" />
                    </span>
                    <span className="sf-display mt-4 text-2xl group-hover:underline">{categoryLabel(c.key, locale)}</span>
                    <span className="text-xs text-stone-600">{t.designsCount(c.count)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Paket */}
        <section id="paket" aria-labelledby="paket-h" className="scroll-mt-24">
          <SectionHead id="paket-h" title={t.nav.packages} />
          <div className="mx-auto grid max-w-5xl gap-6 md:grid-cols-2">
            {pkgs.map((p) => {
              const b = t.pkgBanner[p.code];
              const compatible = designs.filter((d) => d.packages.includes(p.code));
              const dark = p.code === "potret";
              return (
                <article key={p.code} className={`flex flex-col items-center gap-4 rounded-[2.25rem] px-8 py-12 text-center sm:px-12 ${dark ? "bg-olive-800 text-ivory-50 shadow-[0_40px_70px_-40px_rgba(52,58,36,0.8)]" : "sf-glow bg-white/50 shadow-[var(--sf-shadow)]"}`}>
                  <h3 className={`sf-display text-5xl ${dark ? "!text-ivory-50" : ""}`}>{b.title}</h3>
                  <p className={`text-2xl font-semibold tabular-nums ${dark ? "text-gold-300" : "text-ink"}`}>{formatRupiah(p.price_idr)}</p>
                  <p className={`max-w-[34ch] leading-relaxed ${dark ? "text-olive-100" : "text-stone-700"}`}>{b.body}</p>
                  {compatible.length > 0 && (
                    <Link href={`/desain?paket=${p.code}`} className={`mt-3 ${dark ? "btn-ink !bg-ivory-50 !text-olive-800 hover:!bg-gold-300" : "btn-ink"}`}>{b.cta}</Link>
                  )}
                </article>
              );
            })}
          </div>
        </section>

        {/* Desain terbaru */}
        {arrivals.length > 0 && (
          <section aria-labelledby="baru-h">
            <SectionHead id="baru-h" title={t.newArrivals} link="/desain?urut=newest" linkLabel={t.viewAll} />
            <ProductRow items={arrivals} locale={locale} now={now} />
          </section>
        )}

        {/* Cara kerja: urutan memang informasi, jadi diberi nomor */}
        <section id="cara-kerja" aria-labelledby="cara-h" className="scroll-mt-24">
          <SectionHead id="cara-h" title={t.howTitle} />
          <ol className="mx-auto grid max-w-5xl gap-x-10 gap-y-10 text-center sm:grid-cols-2 lg:grid-cols-4">
            {t.how.map(([title, body], k) => (
              <li key={title} className="flex flex-col items-center">
                <span className="sf-display text-6xl text-gold-500">{k + 1}</span>
                <p className="mt-2 font-semibold text-ink">{title}</p>
                <p className="mt-1 max-w-[26ch] text-sm leading-relaxed text-stone-600">{body}</p>
              </li>
            ))}
          </ol>
          {designs.length > 0 && (
            <div className="mt-14 flex flex-col items-center gap-5 text-center">
              <p className="max-w-[48ch] text-stone-700">{t.exploreBody(designs.length)}</p>
              <Link href="/desain" className="btn-ink">{t.nav.all}</Link>
            </div>
          )}
        </section>

        {/* Perbandingan paket */}
        <section aria-labelledby="banding-h" className="mx-auto max-w-4xl">
          <SectionHead id="banding-h" title={t.compareTitle} />
          <div className="overflow-x-auto rounded-[2rem] bg-white/55 px-2 shadow-[var(--sf-shadow)] sm:px-6">
            <table className="w-full min-w-[32rem] text-left text-sm">
              <thead>
                <tr>
                  <th scope="col" className="px-3 py-6 align-bottom font-medium text-stone-600">{t.compare.feature}</th>
                  {pkgs.map((p) => (
                    <th key={p.code} scope="col" className="px-3 py-6 text-center align-bottom">
                      <span className="sf-display block text-3xl">{t.pkgBanner[p.code].title}</span>
                      <span className="mt-1 block text-base font-semibold tabular-nums text-ink">{formatRupiah(p.price_idr)}</span>
                      <span className="block text-xs font-normal text-stone-600">{STORE[locale].packages[p.code].desc}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200/60">
                <tr>
                  <th scope="row" className="px-3 py-3.5 font-medium text-ink">{t.compare.photo}</th>
                  {pkgs.map((p) => <td key={p.code} className="px-3 py-3.5 text-center">{p.allows_photo ? <Icon name="check" className="inline h-5 w-5 text-olive-700" /> : <span className="text-stone-400">—</span>}</td>)}
                </tr>
                <tr>
                  <th scope="row" className="px-3 py-3.5 font-medium text-ink">{t.compare.quota}</th>
                  {pkgs.map((p) => <td key={p.code} className="px-3 py-3.5 text-center tabular-nums">{p.default_quota}</td>)}
                </tr>
                <tr>
                  <th scope="row" className="px-3 py-3.5 font-medium text-ink">{t.compare.active}</th>
                  {pkgs.map((p) => <td key={p.code} className="px-3 py-3.5 text-center">{t.compare.activeVal(p.default_active_days_after_event)}</td>)}
                </tr>
                {t.compare.common.map((f) => (
                  <tr key={f}>
                    <th scope="row" className="px-3 py-3.5 font-medium text-ink">{f}</th>
                    {pkgs.map((p) => <td key={p.code} className="px-3 py-3.5 text-center"><Icon name="check" className="inline h-5 w-5 text-olive-700" /></td>)}
                  </tr>
                ))}
                <tr>
                  <td />
                  {pkgs.map((p) => (
                    <td key={p.code} className="px-3 py-6 text-center">
                      {designs.some((d) => d.packages.includes(p.code)) && <Link href={`/desain?paket=${p.code}`} className="btn-line !px-5 !py-2.5">{t.compare.browse}</Link>}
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
          <div className="space-y-3">
            {t.faq({ quota: pkgByCode.klasik?.default_quota ?? 10, days: pkgByCode.klasik?.default_active_days_after_event ?? 30, support: !!help }).map(([q, a]) => (
              <details key={q} className="group rounded-[1.5rem] bg-white/55 px-6 py-5 shadow-[0_14px_30px_-24px_rgba(74,52,30,0.5)] open:bg-white/80">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-ink [&::-webkit-details-marker]:hidden">
                  {q}
                  <Icon name="right" className="h-5 w-5 shrink-0 text-gold-600 transition-transform duration-300 group-open:rotate-90" />
                </summary>
                <p className="mt-3 max-w-[65ch] leading-relaxed text-stone-700">{a}</p>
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
