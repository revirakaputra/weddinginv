// Halaman detail desain (seperti halaman produk): galeri pratinjau, pilih paket, pesan, dan desain terkait.
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDb } from "@/lib/db";
import { listPackages } from "@/lib/services";
import { getPromo } from "@/lib/store";
import { categoryLabel, colorLabel, getPublishedDesign, publishedDesigns, relatedDesigns } from "@/lib/catalog";
import { storeLocale } from "@/lib/storeLocale";
import { SF } from "@/lib/i18n/storefront";
import StoreHeader from "@/components/store/StoreHeader";
import StorefrontActivity from "@/components/store/StorefrontActivity";
import StoreFooter from "@/components/store/StoreFooter";
import ProductCard from "@/components/store/ProductCard";
import DesignGallery from "@/components/store/DesignGallery";
import PackagePicker from "@/components/store/PackagePicker";
import DesignArt from "@/components/store/DesignArt";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ tema: string }> }) {
  const d = await getPublishedDesign(await getDb(), (await params).tema, await storeLocale());
  return d ? { title: d.name, description: d.description } : {};
}

export default async function DesignDetail({ params, searchParams }: { params: Promise<{ tema: string }>; searchParams: Promise<{ paket?: string }> }) {
  const { tema } = await params;
  const sp = await searchParams;
  const locale = await storeLocale();
  const t = SF[locale];
  const db = await getDb();
  const [design, all, pkgs, promo] = await Promise.all([getPublishedDesign(db, tema, locale), publishedDesigns(db, locale), listPackages(db), getPromo(db)]);
  if (!design) notFound();
  const offered = pkgs.filter((p) => design.packages.includes(p.code));
  const related = relatedDesigns(all, design);
  const initial = design.packages.includes(sp.paket as "potret") ? (sp.paket as "klasik" | "potret") : offered[0].code;
  const embed = (pkg: string) => `/desain/${design.slug}/pratinjau?paket=${pkg}&embed=1`;

  return (
    <div className="paper min-h-screen [&_p]:text-pretty" lang={locale}>
      <StorefrontActivity stage="design" slug={design.slug} />
      <StoreHeader locale={locale} />
      <main className="mx-auto max-w-7xl px-4 pb-4 pt-6">
        <nav aria-label="Breadcrumb" className="text-sm text-stone-600">
          <ol className="flex flex-wrap gap-2">
            <li><Link href="/" className="hover:underline">{t.catalog.home}</Link></li><li aria-hidden>/</li>
            <li><Link href="/desain" className="hover:underline">{t.catalog.title}</Link></li><li aria-hidden>/</li>
            <li><Link href={`/desain?kategori=${design.category}`} className="hover:underline">{categoryLabel(design.category, locale)}</Link></li><li aria-hidden>/</li>
            <li aria-current="page" className="text-ink">{design.name}</li>
          </ol>
        </nav>

        <div className="mt-5 grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:gap-12">
          <DesignGallery
            name={design.name}
            live={embed(initial)}
            art={<DesignArt design={design} eager />}
            images={design.gallery}
            labels={{ mobile: t.detail.mobile, gallery: t.detail.gallery, showImage: t.detail.showImage, previewOf: t.detail.previewOf(design.name) }}
          />

          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold-700">{categoryLabel(design.category, locale)}</p>
            <h1 className="mt-1 font-serif text-4xl italic text-olive-800 sm:text-5xl">{design.name}</h1>
            {design.description && <p className="mt-3 leading-relaxed text-stone-700">{design.description}</p>}
            {design.colors.length > 0 && <p className="mt-2 text-sm text-stone-600">{design.colors.map((c) => colorLabel(c, locale)).join(" · ")}</p>}

            <PackagePicker
              locale={locale}
              design={design.slug}
              demo={design.demoUrl}
              initial={initial}
              code={promo.enabled ? promo.code : ""}
              packages={offered.map((p) => ({ code: p.code, price: p.price_idr, photo: !!p.allows_photo, quota: p.default_quota, days: p.default_active_days_after_event }))}
            />
          </div>
        </div>

        {related.length > 0 && (
          <section aria-labelledby="terkait" className="mt-16">
            <h2 id="terkait" className="mb-5 font-serif text-3xl italic text-olive-800">{t.detail.related}</h2>
            <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {related.map((d) => <li key={d.slug}><ProductCard d={d} locale={locale} now={Date.now()} /></li>)}
            </ul>
          </section>
        )}
      </main>
      <StoreFooter locale={locale} />
    </div>
  );
}
