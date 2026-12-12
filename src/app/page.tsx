// Halaman depan = toko showcase untuk calon client. Penjual & client masuk lewat tombol "Masuk".
import Link from "next/link";
import { getDb } from "@/lib/db";
import { listPackages, THEMES } from "@/lib/services";
import { getPromo } from "@/lib/store";
import { storeLocale } from "@/lib/storeLocale";
import { STORE } from "@/lib/i18n/store";
import { formatRupiah } from "@/lib/format";
import { GoldDivider } from "@/components/ornaments";
import StoreHeader from "@/components/store/StoreHeader";
import PromoPopup from "@/components/store/PromoPopup";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const t = STORE[await storeLocale()];
  return { title: `${t.brand} — ${t.heroTitle}`, description: t.heroBody };
}

const THUMB: Record<string, React.CSSProperties> = {
  klasik: { background: "radial-gradient(ellipse at 30% 10%, #fff, transparent 60%), linear-gradient(160deg,#fdfaf3,#efe4cc)" },
  burgundy: { backgroundImage: "url(/themes/burgundy/backdrop.webp)", backgroundSize: "cover", backgroundPosition: "center" },
};

export default async function Home() {
  const locale = await storeLocale();
  const t = STORE[locale];
  const db = await getDb();
  const pkgs = await listPackages(db);
  const promo = await getPromo(db);
  const kode = promo.enabled && promo.code ? `&kode=${encodeURIComponent(promo.code)}` : "";

  return (
    <div className="paper min-h-screen" lang={locale}>
      <StoreHeader locale={locale} />

      <section className="mx-auto max-w-3xl px-5 py-16 text-center sm:py-24">
        <p className="text-xs font-semibold uppercase tracking-[0.35em] text-gold-600">{t.heroKicker}</p>
        <h1 className="mt-4 font-serif text-5xl italic leading-tight text-olive-800 sm:text-6xl">{t.heroTitle}</h1>
        <GoldDivider className="my-7" />
        <p className="mx-auto max-w-xl text-lg leading-relaxed text-stone-700">{t.heroBody}</p>
        <a href="#desain" className="btn-primary mt-8 rounded-full px-8 py-3 text-base">{t.heroCta}</a>
      </section>

      <section aria-labelledby="how" className="mx-auto max-w-5xl px-5 pb-16">
        <h2 id="how" className="sr-only">{t.how}</h2>
        <ol className="grid gap-4 sm:grid-cols-3">
          {t.steps.map(([title, body], i) => (
            <li key={i} className="rounded-2xl border border-gold-300/60 bg-ivory-50/80 p-5">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-olive-600 font-semibold text-white">{i + 1}</span>
              <p className="mt-3 font-semibold text-ink">{title}</p>
              <p className="mt-1 text-sm text-stone-600">{body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="desain" aria-labelledby="designs" className="scroll-mt-20 bg-ivory-100/60 py-16">
        <div className="mx-auto max-w-6xl px-5">
          <div className="text-center">
            <h2 id="designs" className="font-serif text-4xl italic text-olive-800">{t.designs}</h2>
            <p className="mt-2 text-stone-600">{t.designsBody}</p>
          </div>
          <div className="mt-10 grid gap-8 md:grid-cols-2">
            {THEMES.map((theme) => (
              <article key={theme} className="overflow-hidden rounded-3xl border border-gold-300/70 bg-white shadow-sm">
                <div className="relative flex aspect-[16/10] items-center justify-center" style={THUMB[theme]}>
                  {theme === "burgundy" ? (
                    <img src="/themes/burgundy/frame.webp" alt="" className="h-[85%] w-auto drop-shadow-2xl" />
                  ) : (
                    <p className="font-serif text-4xl italic text-olive-800">Rani <span className="text-gold-500">&amp;</span> Arga</p>
                  )}
                </div>
                <div className="p-6">
                  <h3 className="font-serif text-3xl italic text-olive-800">{t.themes[theme].name}</h3>
                  <p className="mt-1 text-sm text-stone-600">{t.themes[theme].desc}</p>
                  <ul className="mt-5 space-y-3">
                    {pkgs.map((p) => (
                      <li key={p.code} className="flex flex-wrap items-center gap-3 rounded-xl border border-stone-200 p-3">
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-ink">{t.packages[p.code as "klasik" | "potret"].name}</p>
                          <p className="text-xs text-stone-500">{t.packages[p.code as "klasik" | "potret"].desc}</p>
                        </div>
                        <p className="font-bold text-olive-700">{formatRupiah(p.price_idr)}</p>
                        <div className="flex gap-2">
                          <Link href={`/desain/${theme}?paket=${p.code}`} className="btn-secondary btn-sm">{t.preview}</Link>
                          <Link href={`/beli?tema=${theme}&paket=${p.code}${kode}`} className="btn-primary btn-sm">{t.buy}</Link>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            ))}
          </div>

          <div className="mx-auto mt-12 max-w-3xl rounded-2xl border border-gold-300/60 bg-ivory-50 p-6">
            <h3 className="font-semibold text-ink">{t.features}</h3>
            <ul className="mt-3 grid gap-2 text-sm text-stone-700 sm:grid-cols-2">
              {t.featureList.map((f) => <li key={f}>✓ {f}</li>)}
            </ul>
          </div>
        </div>
      </section>

      <footer className="py-10 text-center text-xs text-stone-500">{t.footer}</footer>

      {promo.enabled && (
        <PromoPopup
          title={promo.title[locale]}
          body={promo.body[locale]}
          code={promo.code}
          cta={promo.cta[locale]}
          closeLabel={t.close}
          copiedLabel={t.copied}
          useLabel={t.useCode}
          version={`${promo.title.id}|${promo.code}`.slice(0, 60)}
        />
      )}
    </div>
  );
}
