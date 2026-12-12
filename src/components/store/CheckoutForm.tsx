"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { checkDiscountAction, startCheckoutAction, type DiscountCheck } from "@/app/beli/actions";
import { formatRupiah, type Locale } from "@/lib/format";
import { STORE } from "@/lib/i18n/store";
import type { Theme } from "@/lib/services";

type Props = { locale: Locale; theme: Theme; pkg: "klasik" | "potret"; price: number; initialCode: string; ready: boolean; sandbox: boolean; devSim: boolean };

export default function CheckoutForm(p: Props) {
  const t = STORE[p.locale];
  const [state, action, pending] = useActionState(startCheckoutAction, null);
  const v = state?.values ?? {};
  const [code, setCode] = useState(v.discount ?? p.initialCode);
  const [disc, setDisc] = useState<DiscountCheck | null>(null);
  const [checking, startCheck] = useTransition();
  const auto = useRef(false);

  function apply(c = code) {
    if (!c.trim()) { setDisc(null); return; }
    startCheck(async () => setDisc(await checkDiscountAction(c, p.pkg)));
  }
  // Kode dari pop-up promo diterapkan otomatis sekali.
  useEffect(() => {
    if (auto.current || !p.initialCode) return;
    auto.current = true;
    apply(p.initialCode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const okDisc = disc?.ok ? disc : null;
  const amount = okDisc ? okDisc.amount : p.price;
  const minDate = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
  const canPay = p.ready || amount === 0;

  return (
    <form action={action} className="mt-8 space-y-5">
      <input type="hidden" name="theme" value={p.theme} />
      <input type="hidden" name="package" value={p.pkg} />
      <input type="hidden" name="discount" value={okDisc ? okDisc.code : ""} />

      <section className="card flex items-center gap-3 p-4">
        <div className="min-w-0 flex-1">
          <p className="text-xs text-stone-500">{t.yourDesign}</p>
          <p className="font-semibold text-ink">{t.themes[p.theme].name} · {t.packages[p.pkg].name}</p>
        </div>
        <Link href="/#desain" className="text-sm font-medium text-olive-700 underline">{t.change}</Link>
      </section>

      <section className="card space-y-4 p-5">
        <div>
          <label htmlFor="email" className="label">{t.email}</label>
          <input id="email" name="email" type="email" required autoComplete="email" defaultValue={v.email} className="input" />
          <p className="hint">{t.emailHint}</p>
        </div>
        <div>
          <label htmlFor="name" className="label">{t.name}</label>
          <input id="name" name="name" required autoComplete="name" defaultValue={v.name} className="input" />
        </div>
        <div>
          <label htmlFor="couple" className="label">{t.couple}</label>
          <input id="couple" name="couple" required defaultValue={v.couple} className="input" />
          <p className="hint">{t.coupleHint}</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="eventDate" className="label">{t.eventDate}</label>
            <input id="eventDate" name="eventDate" type="date" required min={minDate} defaultValue={v.eventDate} className="input" />
          </div>
          <div>
            <label htmlFor="invLocale" className="label">{t.invLang}</label>
            <select id="invLocale" name="invLocale" defaultValue={v.invLocale ?? p.locale} className="input">
              <option value="id">{t.langNames.id}</option>
              <option value="en">{t.langNames.en}</option>
            </select>
          </div>
        </div>
      </section>

      <section className="card space-y-3 p-5">
        <label htmlFor="code" className="label">{t.discount}</label>
        <div className="flex gap-2">
          <input id="code" value={code} onChange={(e) => { setCode(e.target.value.toUpperCase()); setDisc(null); }} className="input font-mono uppercase" autoComplete="off" />
          <button type="button" onClick={() => apply()} disabled={checking || !code.trim()} className="btn-secondary shrink-0">{t.apply}</button>
        </div>
        {disc && (disc.ok
          ? <p role="status" className="text-sm text-olive-700">{t.applied(disc.percent)}</p>
          : <p role="alert" className="text-sm text-red-700">{disc.error}</p>)}

        <dl className="space-y-1 border-t border-stone-200 pt-3 text-sm">
          <div className="flex justify-between"><dt className="text-stone-600">{t.price}</dt><dd>{formatRupiah(p.price)}</dd></div>
          {okDisc && <div className="flex justify-between text-olive-700"><dt>{t.discountLine} ({okDisc.code} · {okDisc.percent}%)</dt><dd>− {formatRupiah(okDisc.discount)}</dd></div>}
          <div className="flex justify-between text-lg font-bold text-ink"><dt>{t.total}</dt><dd>{formatRupiah(amount)}</dd></div>
        </dl>
      </section>

      {state?.error && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{state.error}</p>}
      {!canPay && !p.devSim && <p className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">{t.notReady}</p>}
      {p.sandbox && <p className="rounded-lg bg-sky-50 px-4 py-3 text-xs text-sky-800">{t.sandbox}</p>}

      <button disabled={pending || !canPay} className="btn-primary w-full rounded-full py-3.5 text-base">
        {pending ? t.paying : amount === 0 ? t.free : `${t.pay} · ${formatRupiah(amount)}`}
      </button>
      {p.devSim && amount > 0 && (
        <button name="simulate" value="1" disabled={pending} className="btn-secondary w-full text-xs">{t.devSim}</button>
      )}
      <p className="text-center text-xs text-stone-500">{t.agree}</p>
    </form>
  );
}
