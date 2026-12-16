// Pratinjau desain untuk calon pembeli menggunakan data undangan contoh.
import Link from "next/link";
import { notFound } from "next/navigation";
import StorefrontActivity from "@/components/store/StorefrontActivity";
import InvitationView from "@/components/invitation/InvitationView";
import { getDb } from "@/lib/db";
import { getPublishedDesign } from "@/lib/catalog";
import { SF } from "@/lib/i18n/storefront";
import PhoneMockup from "@/components/store/PhoneMockup";
import Icon from "@/components/store/Icon";
import { storeLocale } from "@/lib/storeLocale";
import { STORE } from "@/lib/i18n/store";
import { sampleInvitation } from "@/lib/sampleInvitation";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false } };

export default async function DesignPreview({ params, searchParams }: { params: Promise<{ tema: string }>; searchParams: Promise<{ paket?: string; embed?: string; tampil?: string }> }) {
  const { tema } = await params;
  const sp = await searchParams;
  const locale = await storeLocale();
  const design = await getPublishedDesign(await getDb(), tema, locale);
  if (!design) notFound();
  const pkg = design.packages.includes(sp.paket as "potret") ? (sp.paket as "klasik" | "potret") : design.packages.includes("potret") ? "potret" : "klasik";
  const data = { ...sampleInvitation(design.theme, pkg, locale), style: design.style };
  // Dipakai di dalam bingkai HP (halaman detail / mode HP): tanpa bar atas.
  if (sp.embed === "1") return (
    <>
      <StorefrontActivity stage="preview" slug={design.slug} embedded />
      <InvitationView mode="preview" data={data} />
    </>
  );

  const t = STORE[locale];
  const f = SF[locale];
  const phone = sp.tampil === "hp";
  const self = (over: Record<string, string>) => `/desain/${design.slug}/pratinjau?${new URLSearchParams({ paket: pkg, ...over })}`;
  const seg = (on: boolean) => `flex items-center gap-1 rounded-full px-2.5 py-1 ${on ? "bg-white text-ink" : "text-ivory-50 hover:bg-white/10"}`;
  return (
    <>
      <StorefrontActivity stage="preview" slug={design.slug} />
      <div className="fixed inset-x-0 top-0 z-[70] flex items-center gap-2 bg-ink/90 px-3 py-2 text-xs text-ivory-50 backdrop-blur sm:text-sm">
        <Link href={`/desain/${design.slug}`} className="rounded-full px-2 py-1 hover:bg-white/10">{t.back}</Link>
        <span className="hidden flex-1 truncate text-center md:block">{t.demoBanner} · {design.name} · {t.packages[pkg].name}</span>
        <span className="flex-1 md:hidden" />
        <div role="group" aria-label={f.preview.device} className="hidden rounded-full bg-white/10 p-0.5 sm:flex">
          <Link href={self({ tampil: "hp" })} aria-current={phone} className={seg(phone)}><Icon name="phone" className="h-4 w-4" />{f.preview.mobile}</Link>
          <Link href={self({})} aria-current={!phone} className={seg(!phone)}><Icon name="monitor" className="h-4 w-4" />{f.preview.desktop}</Link>
        </div>
        <Link href={`/beli?desain=${design.slug}&paket=${pkg}`} className="rounded-full bg-gold-400 px-4 py-1.5 font-semibold text-ink">{t.demoBuy}</Link>
      </div>
      {phone ? (
        <div className="flex min-h-screen items-center justify-center bg-stone-200 px-4 pb-6 pt-16">
          <PhoneMockup className="h-[min(80vh,760px)]">
            <iframe src={self({ embed: "1" })} title={f.detail.previewOf(design.name)} className="h-full w-full border-0" />
          </PhoneMockup>
        </div>
      ) : (
        <InvitationView mode="preview" data={data} />
      )}
    </>
  );
}
