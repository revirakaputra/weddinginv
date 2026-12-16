import { getDb } from "@/lib/db";
import { notFound } from "next/navigation";
import { getPackage } from "@/lib/services";
import { getPublishedDesign } from "@/lib/catalog";
import { storeLocale } from "@/lib/storeLocale";
import { STORE } from "@/lib/i18n/store";
import { midtransConfigured, midtransSandbox } from "@/lib/midtrans";
import StoreHeader from "@/components/store/StoreHeader";
import StorefrontActivity from "@/components/store/StorefrontActivity";
import CheckoutForm from "@/components/store/CheckoutForm";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return { title: STORE[await storeLocale()].checkoutTitle, robots: { index: false } };
}

export default async function Buy({ searchParams }: { searchParams: Promise<{ desain?: string; tema?: string; paket?: string; kode?: string }> }) {
  const sp = await searchParams;
  const locale = await storeLocale();
  const t = STORE[locale];
  const db = await getDb();
  const design = await getPublishedDesign(db, String(sp.desain ?? sp.tema ?? ""), locale);
  if (!design) notFound();
  const pkgCode = design.packages.includes(sp.paket as "potret") ? (sp.paket as "klasik" | "potret") : design.packages[0];
  const pkg = (await getPackage(db, pkgCode))!;
  const ready = midtransConfigured();
  const devSim = !ready && process.env.NODE_ENV !== "production";
  return (
    <div className="paper min-h-screen" lang={locale}>
      <StorefrontActivity stage="checkout" slug={design.slug} />
      <StoreHeader locale={locale} />
      <main className="mx-auto max-w-xl px-5 py-10">
        <h1 className="text-center font-serif text-4xl italic text-olive-800">{t.checkoutTitle}</h1>
        <CheckoutForm
          locale={locale}
          design={design.slug}
          designName={design.name}
          pkg={pkgCode}
          price={pkg.price_idr}
          initialCode={typeof sp.kode === "string" ? sp.kode.slice(0, 24) : ""}
          ready={ready}
          sandbox={ready && midtransSandbox()}
          devSim={devSim}
        />
      </main>
    </div>
  );
}
