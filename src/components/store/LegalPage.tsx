import { notFound } from "next/navigation";
import { getDb } from "@/lib/db";
import { getStorefront, pick } from "@/lib/catalog";
import { storeLocale } from "@/lib/storeLocale";
import { SF } from "@/lib/i18n/storefront";
import StoreHeader from "./StoreHeader";
import StoreFooter from "./StoreFooter";

/** Halaman teks yang ditulis penjual di pengaturan toko; 404 bila belum diisi. */
export default async function LegalPage({ kind }: { kind: "privacy" | "terms" }) {
  const locale = await storeLocale();
  const sf = await getStorefront(await getDb());
  const body = pick(sf[kind], locale);
  if (!body) notFound();
  const title = kind === "privacy" ? SF[locale].footer.privacy : SF[locale].footer.terms;
  return (
    <div className="paper min-h-screen" lang={locale}>
      <StoreHeader locale={locale} />
      <main className="mx-auto max-w-3xl px-5 py-10">
        <h1 className="font-serif text-4xl italic text-olive-800">{title}</h1>
        <div className="mt-6 whitespace-pre-line leading-relaxed text-stone-700">{body}</div>
      </main>
      <StoreFooter locale={locale} />
    </div>
  );
}
