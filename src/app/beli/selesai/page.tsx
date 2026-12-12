import Link from "next/link";
import { getDb } from "@/lib/db";
import { getCheckout } from "@/lib/store";
import { syncCheckout } from "@/lib/storeSync";
import { storeLocale } from "@/lib/storeLocale";
import { STORE } from "@/lib/i18n/store";
import { designName } from "@/lib/designName";
import { formatRupiah } from "@/lib/format";
import StoreHeader from "@/components/store/StoreHeader";
import AutoRefresh from "@/components/store/AutoRefresh";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false } };

export default async function Done({ searchParams }: { searchParams: Promise<{ order_id?: string }> }) {
  const { order_id } = await searchParams;
  const locale = await storeLocale();
  const t = STORE[locale];
  const id = typeof order_id === "string" && /^UND-[A-Z0-9-]{5,40}$/.test(order_id) ? order_id : "";
  const co = id ? (await syncCheckout(id)) ?? (await getCheckout(await getDb(), id)) : undefined;

  const state = !co ? "failed" : co.status === "paid" ? "paid" : co.status === "pending" ? "pending" : "failed";
  const title = state === "paid" ? t.doneTitlePaid : state === "pending" ? t.doneTitlePending : t.doneTitleFailed;
  const body = state === "paid" ? t.doneBodyPaid(co!.email) : state === "pending" ? t.doneBodyPending : t.doneBodyFailed;

  return (
    <div className="paper min-h-screen">
      <StoreHeader locale={locale} />
      <main className="mx-auto max-w-lg px-5 py-16 text-center">
        <p className="font-serif text-6xl text-gold-500" aria-hidden>{state === "paid" ? "✓" : state === "pending" ? "…" : "✕"}</p>
        <h1 className="mt-4 font-serif text-4xl italic text-olive-800">{title}</h1>
        <p className="mt-4 text-stone-700">{body}</p>
        {co && (
          <div className="card mt-8 p-5 text-left text-sm">
            <p className="text-stone-500">{t.orderNo}</p>
            <p className="font-mono font-semibold text-ink">{co.id}</p>
            <p className="mt-3 text-stone-700">{co.couple_label} · {(await designName(await getDb(), co.design_slug ?? co.theme, locale)) ?? co.theme} · {t.packages[co.package_code as "klasik" | "potret"].name}</p>
            <p className="font-semibold text-ink">{formatRupiah(co.amount_idr)}</p>
            {state === "paid" && !co.email_sent_at && <p className="mt-3 text-amber-700">{t.emailPending}</p>}
          </div>
        )}
        {state === "pending" && <AutoRefresh seconds={6} />}
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {state === "failed" && <Link href="/desain" className="btn-primary">{t.tryAgain}</Link>}
          <Link href="/" className="btn-secondary">{t.home}</Link>
        </div>
      </main>
    </div>
  );
}
