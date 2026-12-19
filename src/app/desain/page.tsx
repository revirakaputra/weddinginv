// Katalog semua desain: cari, saring, urutkan, dan halaman — semua lewat URL sehingga bisa dibagikan & bekerja tanpa JavaScript.
import Link from "next/link";
import { getDb } from "@/lib/db";
import { categoriesOf, categoryLabel, colorLabel, colorsOf, colorSwatch, filterDesigns, hasPopularity, publishedDesigns, SORTS } from "@/lib/catalog";
import { listPackages } from "@/lib/services";
import { storeLocale } from "@/lib/storeLocale";
import { SF } from "@/lib/i18n/storefront";
import StoreHeader from "@/components/store/StoreHeader";
import StorefrontActivity from "@/components/store/StorefrontActivity";
import StoreFooter from "@/components/store/StoreFooter";
import ProductCard from "@/components/store/ProductCard";
import AutoSubmitSelect from "@/components/store/AutoSubmitSelect";
import Icon from "@/components/store/Icon";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return { title: SF[await storeLocale()].catalog.title };
}

type SP = { q?: string; kategori?: string; warna?: string; paket?: string; urut?: string; hal?: string; fokus?: string };

export default async function Catalog({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const locale = await storeLocale();
  const t = SF[locale];
  const c = t.catalog;
  const db = await getDb();
  const [designs, pkgs] = await Promise.all([publishedDesigns(db, locale), listPackages(db)]);
  const q = typeof sp.q === "string" ? sp.q.slice(0, 80) : "";
  const res = filterDesigns(designs, { q, category: sp.kategori, color: sp.warna, pkg: sp.paket, sort: sp.urut, page: Number(sp.hal) || 1 }, locale);
  const cats = categoriesOf(designs);
  const colors = colorsOf(designs);
  const sorts = SORTS.filter((s) => s !== "popular" || hasPopularity(designs));
  const filtered = !!(q || sp.kategori || sp.warna || sp.paket);
  const now = Date.now();

  const href = (over: Partial<SP>) => {
    const p = new URLSearchParams();
    const m = { q, kategori: sp.kategori, warna: sp.warna, paket: sp.paket, urut: sp.urut, ...over };
    for (const [k, v] of Object.entries(m)) if (v) p.set(k, String(v));
    const s = p.toString();
    return `/desain${s ? `?${s}` : ""}`;
  };
  const chip = (active: boolean) => `inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm transition-colors ${active ? "bg-olive-800 text-ivory-50" : "bg-white/60 text-stone-700 ring-1 ring-olive-800/10 hover:bg-white"}`;

  const Filters = (
    <div className="space-y-5">
      {cats.length > 1 && (
        <fieldset>
          <legend className="mb-2.5 text-sm font-semibold text-ink">{c.category}</legend>
          <div className="flex flex-wrap gap-2">
            <Link href={href({ kategori: undefined, hal: undefined })} className={chip(!sp.kategori)}>{c.all}</Link>
            {cats.map((x) => <Link key={x.key} href={href({ kategori: x.key, hal: undefined })} className={chip(sp.kategori === x.key)}>{categoryLabel(x.key, locale)} <span className="opacity-70">{x.count}</span></Link>)}
          </div>
        </fieldset>
      )}
      {colors.length > 1 && (
        <fieldset>
          <legend className="mb-2.5 text-sm font-semibold text-ink">{c.color}</legend>
          <div className="flex flex-wrap gap-2">
            <Link href={href({ warna: undefined, hal: undefined })} className={chip(!sp.warna)}>{c.all}</Link>
            {colors.map((k) => (
              <Link key={k} href={href({ warna: k, hal: undefined })} className={chip(sp.warna === k)}>
                {colorSwatch(k) && <span className="h-3.5 w-3.5 rounded-full border border-black/10" style={{ background: colorSwatch(k)! }} aria-hidden />}
                {colorLabel(k, locale)}
              </Link>
            ))}
          </div>
        </fieldset>
      )}
      <fieldset>
        <legend className="mb-2.5 text-sm font-semibold text-ink">{c.pkg}</legend>
        <div className="flex flex-wrap gap-2">
          <Link href={href({ paket: undefined, hal: undefined })} className={chip(!sp.paket)}>{c.all}</Link>
          {pkgs.map((p) => <Link key={p.code} href={href({ paket: p.code, hal: undefined })} className={chip(sp.paket === p.code)}>{t.pkgBanner[p.code].title}</Link>)}
        </div>
      </fieldset>
      {filtered && <Link href="/desain" className="inline-block text-sm font-semibold text-olive-700 underline">{c.reset}</Link>}
    </div>
  );

  return (
    <div className="storefront paper min-h-screen [&_p]:text-pretty" lang={locale}>
      <StorefrontActivity stage="showcase" />
      <StoreHeader locale={locale} />
      <main className="mx-auto max-w-7xl px-4 pb-8 pt-8 sm:px-6">
        <nav aria-label="Breadcrumb" className="text-sm text-stone-600">
          <ol className="flex gap-2"><li><Link href="/" className="hover:underline">{c.home}</Link></li><li aria-hidden>/</li><li aria-current="page" className="text-ink">{c.title}</li></ol>
        </nav>
        <h1 className="sf-display mt-4 text-center text-5xl sm:text-6xl">{c.title}</h1>

        <form action="/desain" role="search" className="mx-auto mt-8 flex max-w-2xl gap-2">
          {sp.kategori && <input type="hidden" name="kategori" value={sp.kategori} />}
          {sp.warna && <input type="hidden" name="warna" value={sp.warna} />}
          {sp.paket && <input type="hidden" name="paket" value={sp.paket} />}
          {sp.urut && <input type="hidden" name="urut" value={sp.urut} />}
          <label htmlFor="cari" className="sr-only">{c.search}</label>
          <div className="relative flex-1">
            <Icon name="search" className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-stone-400" />
            <input id="cari" name="q" type="search" defaultValue={q} placeholder={c.search} autoFocus={sp.fokus === "1"} className="input rounded-full border-0 bg-white/80 py-3 pl-11 shadow-[0_14px_30px_-22px_rgba(74,52,30,0.5)] ring-1 ring-olive-800/10" />
          </div>
          <button className="btn-ink !py-2.5">{c.searchBtn}</button>
        </form>

        <div className="mt-8 grid gap-10 lg:grid-cols-[15rem_1fr]">
          <aside className="hidden lg:block">{Filters}</aside>
          <details className="rounded-[1.5rem] bg-white/60 px-5 py-4 lg:hidden">
            <summary className="cursor-pointer font-semibold text-ink">{c.filters}{filtered ? " •" : ""}</summary>
            <div className="mt-4">{Filters}</div>
          </details>

          <section aria-labelledby="hasil">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 id="hasil" className="text-sm font-normal text-stone-600" aria-live="polite">{c.count(res.total)}</h2>
              <form action="/desain" className="flex items-center gap-2">
                {q && <input type="hidden" name="q" value={q} />}
                {sp.kategori && <input type="hidden" name="kategori" value={sp.kategori} />}
                {sp.warna && <input type="hidden" name="warna" value={sp.warna} />}
                {sp.paket && <input type="hidden" name="paket" value={sp.paket} />}
                <label htmlFor="urut" className="text-sm text-stone-600">{c.sort}</label>
                <AutoSubmitSelect id="urut" name="urut" defaultValue={res.sort} className="input w-auto rounded-full border-0 bg-white/80 py-1.5 text-sm ring-1 ring-olive-800/10">
                  {sorts.map((s) => <option key={s} value={s}>{c.sorts[s]}</option>)}
                </AutoSubmitSelect>
                <noscript><button className="btn-secondary btn-sm">{c.apply}</button></noscript>
              </form>
            </div>

            {designs.length === 0 ? (
              <p className="rounded-[2rem] bg-white/50 px-6 py-14 text-center text-stone-600">{c.empty}</p>
            ) : res.total === 0 ? (
              <div className="rounded-[2rem] bg-white/50 px-6 py-14 text-center">
                <p className="font-semibold text-ink">{c.noResults}</p>
                <p className="mt-1 text-sm text-stone-600">{c.noResultsBody}</p>
                <Link href="/desain" className="btn-line mt-5">{c.reset}</Link>
              </div>
            ) : (
              <ul className="grid grid-cols-2 gap-x-6 gap-y-12 sm:gap-x-8 md:grid-cols-3 xl:grid-cols-4">
                {res.items.map((d) => <li key={d.slug}><ProductCard d={d} locale={locale} now={now} /></li>)}
              </ul>
            )}

            {res.pages > 1 && (
              <nav aria-label={c.page(res.page, res.pages)} className="mt-8 flex items-center justify-center gap-3">
                {res.page > 1 ? <Link href={href({ hal: String(res.page - 1) })} className="btn-line !py-2" rel="prev">{c.prev}</Link> : <span className="btn-line !py-2 pointer-events-none opacity-40">{c.prev}</span>}
                <span className="text-sm text-stone-600">{c.page(res.page, res.pages)}</span>
                {res.page < res.pages ? <Link href={href({ hal: String(res.page + 1) })} className="btn-line !py-2" rel="next">{c.next}</Link> : <span className="btn-line !py-2 pointer-events-none opacity-40">{c.next}</span>}
              </nav>
            )}
          </section>
        </div>
      </main>
      <StoreFooter locale={locale} />
    </div>
  );
}
