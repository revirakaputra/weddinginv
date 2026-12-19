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
import Icon from "@/components/store/Icon";
import { supportHref } from "@/components/store/AnnouncementBar";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const t = SF[await storeLocale()];
  return { title: `${STORE[await storeLocale()].brand} — ${t.hero.title}`, description: t.hero.body };
}

function SectionHead({ id, title, link, linkLabel }: { id: string; title: string; link?: string; linkLabel?: string }) {
  return (
    <div className="mb-8 flex items-end justify-between gap-4 border-b sf-rule pb-4">
      <h2 id={id} className="sf-display text-[2.1rem] sm:text-[2.75rem]">{title}</h2>
      {link && (
        <Link href={link} className="group/l inline-flex shrink-0 items-center gap-1 pb-1 text-sm font-semibold text-olive-800 hover:underline">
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
      <ul className="-mx-4 flex snap-x snap-mandatory gap-5 overflow-x-auto px-4 pb-4 [scrollbar-width:thin] sm:gap-7">
        {items.map((d) => <li key={d.slug} className="w-[62%] shrink-0 snap-start sm:w-[36%] lg:w-[23%]"><ProductCard d={d} locale={locale} now={now} /></li>)}
      </ul>
    );
  }
  return (
    <ul className="grid grid-cols-2 gap-x-5 gap-y-10 sm:gap-x-7 lg:grid-cols-4">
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

      <main className="mx-auto max-w-7xl space-y-24 px-4 pb-8 pt-2 sm:px-6 sm:pt-4">
        {/* Hero + keunggulan dalam satu baris bergaris */}
        <div>
          <HeroCarousel slides={slides} labels={t.hero} />
          <ul className="grid border-b sf-rule sm:grid-cols-2 lg:auto-cols-fr lg:grid-flow-col lg:grid-cols-none" aria-label="Benefits">
            {benefits.map(([icon, title, body]) => (
              <li key={title} className="flex gap-3 border-t sf-rule py-5 first:border-t-0 sm:px-5 sm:[&:nth-child(2)]:border-t-0 lg:border-t-0 lg:border-l lg:first:border-l-0 lg:first:pl-0">
                <Icon name={icon} className="mt-0.5 h-5 w-5 shrink-0 text-gold-600" />
                <span><span className="block font-semibold text-ink">{title}</span><span className="mt-1 block text-sm leading-relaxed text-stone-600">{body}</span></span>
              </li>
            ))}
          </ul>
        </div>

        {/* Desain unggulan */}
        {featured.length > 0 && (
          <section aria-labelledby="unggulan-h">
            <SectionHead id="unggulan-h" title={t.featured} link="/desain" linkLabel={t.viewAll} />
            <ProductRow items={featured} locale={locale} now={now} />
          </section>
        )}

        {/* Belanja per koleksi: daftar indeks, seperti halaman isi buku contoh */}
        {cats.length > 0 && (
          <section id="koleksi" aria-labelledby="koleksi-h" className="scroll-mt-24">
            <SectionHead id="koleksi-h" title={t.categories} />
            <ul className="grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
              {cats.map((c) => (
                <li key={c.key} className="border-b sf-rule">
                  <Link href={`/desain?kategori=${encodeURIComponent(c.key)}`} className="group flex items-center gap-4 py-3.5">
                    <span className="sf-plate block w-14 shrink-0 !p-1"><span className="block aspect-[4/5] overflow-hidden"><DesignArt design={c.sample} /></span></span>
                    <span className="sf-display flex-1 text-2xl group-hover:underline">{categoryLabel(c.key, locale)}</span>
                    <span className="text-sm tabular-nums text-stone-600">{t.designsCount(c.count)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Paket: dua kartu harga berdampingan */}
        <section id="paket" aria-labelledby="paket-h" className="scroll-mt-24">
          <h2 id="paket-h" className="sr-only">{t.nav.packages}</h2>
          <div className="grid border-y sf-rule md:grid-cols-2">
            {pkgs.map((p, k) => {
              const b = t.pkgBanner[p.code];
              const compatible = designs.filter((d) => d.packages.includes(p.code));
              const dark = p.code === "potret";
              return (
                <article key={p.code} className={`flex flex-col gap-6 px-6 py-10 sm:px-10 sm:py-12 ${dark ? "bg-olive-800 text-ivory-50" : ""} ${k ? "" : "md:pr-12"}`}>
                  <div className="flex items-baseline justify-between gap-4">
                    <h3 className={`sf-display text-5xl ${dark ? "!text-ivory-50" : ""}`}>{b.title}</h3>
                    <p className={`text-2xl font-semibold tabular-nums ${dark ? "text-gold-300" : "text-ink"}`}>{formatRupiah(p.price_idr)}</p>
                  </div>
                  <p className={`max-w-[38ch] leading-relaxed ${dark ? "text-olive-100" : "text-stone-700"}`}>{b.body}</p>
                  {compatible.length > 0 && (
                    <Link href={`/desain?paket=${p.code}`} className={`mt-auto self-start ${dark ? "btn-ink !bg-ivory-50 !text-olive-800 hover:!bg-gold-300" : "btn-ink"}`}>{b.cta}</Link>
                  )}
                </article>
              );
            })}
          </div>
        </section>

        {/* Desain terbaru — hanya bila tidak mengulang unggulan */}
        {arrivals.length > 0 && (
          <section aria-labelledby="baru-h">
            <SectionHead id="baru-h" title={t.newArrivals} link="/desain?urut=newest" linkLabel={t.viewAll} />
            <ProductRow items={arrivals} locale={locale} now={now} />
          </section>
        )}

        {/* Cara kerja: urutan memang informasi, jadi diberi nomor */}
        <section id="cara-kerja" aria-labelledby="cara-h" className="scroll-mt-24">
          <SectionHead id="cara-h" title={t.howTitle} />
          <ol className="grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
            {t.how.map(([title, body], k) => (
              <li key={title}>
                <span className="sf-display block text-5xl text-gold-500">{k + 1}</span>
                <p className="mt-3 font-semibold text-ink">{title}</p>
                <p className="mt-1 text-sm leading-relaxed text-stone-600">{body}</p>
              </li>
            ))}
          </ol>
          {designs.length > 0 && (
            <div className="mt-12 flex flex-col items-start gap-4 border-t sf-rule pt-8 sm:flex-row sm:items-center sm:justify-between">
              <p className="max-w-[52ch] text-stone-700">{t.exploreBody(designs.length)}</p>
              <Link href="/desain" className="btn-ink shrink-0">{t.nav.all}</Link>
            </div>
          )}
        </section>

        {/* Perbandingan paket */}
        <section aria-labelledby="banding-h">
          <SectionHead id="banding-h" title={t.compareTitle} />
          <div className="overflow-x-auto">
            <table className="w-full min-w-[32rem] text-left text-sm">
              <thead>
                <tr className="border-b sf-rule">
                  <th scope="col" className="py-4 pr-4 align-bottom font-medium text-stone-600">{t.compare.feature}</th>
                  {pkgs.map((p) => (
                    <th key={p.code} scope="col" className="px-4 py-4 align-bottom">
                      <span className="sf-display block text-3xl">{t.pkgBanner[p.code].title}</span>
                      <span className="mt-1 block text-base font-semibold tabular-nums text-ink">{formatRupiah(p.price_idr)}</span>
                      <span className="block text-xs font-normal text-stone-600">{STORE[locale].packages[p.code].desc}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200/70">
                <tr>
                  <th scope="row" className="py-3.5 pr-4 font-medium text-ink">{t.compare.photo}</th>
                  {pkgs.map((p) => <td key={p.code} className="px-4 py-3.5">{p.allows_photo ? <Icon name="check" className="h-5 w-5 text-olive-700" /> : <span className="text-stone-400">—</span>}</td>)}
                </tr>
                <tr>
                  <th scope="row" className="py-3.5 pr-4 font-medium text-ink">{t.compare.quota}</th>
                  {pkgs.map((p) => <td key={p.code} className="px-4 py-3.5 tabular-nums">{p.default_quota}</td>)}
                </tr>
                <tr>
                  <th scope="row" className="py-3.5 pr-4 font-medium text-ink">{t.compare.active}</th>
                  {pkgs.map((p) => <td key={p.code} className="px-4 py-3.5">{t.compare.activeVal(p.default_active_days_after_event)}</td>)}
                </tr>
                {t.compare.common.map((f) => (
                  <tr key={f}>
                    <th scope="row" className="py-3.5 pr-4 font-medium text-ink">{f}</th>
                    {pkgs.map((p) => <td key={p.code} className="px-4 py-3.5"><Icon name="check" className="h-5 w-5 text-olive-700" /></td>)}
                  </tr>
                ))}
                <tr>
                  <td />
                  {pkgs.map((p) => (
                    <td key={p.code} className="px-4 py-5">
                      {designs.some((d) => d.packages.includes(p.code)) && <Link href={`/desain?paket=${p.code}`} className="btn-line !py-2">{t.compare.browse}</Link>}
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
          <div className="divide-y divide-stone-200/80 border-b sf-rule">
            {t.faq({ quota: pkgByCode.klasik?.default_quota ?? 10, days: pkgByCode.klasik?.default_active_days_after_event ?? 30, support: !!help }).map(([q, a]) => (
              <details key={q} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-semibold text-ink [&::-webkit-details-marker]:hidden">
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
