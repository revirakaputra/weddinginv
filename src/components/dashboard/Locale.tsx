"use client";

import { createContext, useContext, useState, useTransition } from "react";
import { DASH } from "@/lib/i18n/dash";
import type { Locale } from "@/lib/format";
import { setDashLocaleAction } from "@/app/dashboard/actions";

const Ctx = createContext<Locale>("id");

export function LocaleProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  return <Ctx.Provider value={locale}>{children}</Ctx.Provider>;
}
export const useLocale = () => useContext(Ctx);
export const useDash = () => DASH[useContext(Ctx)];

const OPTIONS: { value: Locale; flag: string }[] = [
  { value: "en", flag: "EN" },
  { value: "id", flag: "ID" },
];

/** Pop-up wajib setelah login pertama: client memilih bahasa dashboard. */
export function LanguageModal() {
  const [pending, start] = useTransition();
  const [open, setOpen] = useState(true);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true" aria-labelledby="lang-title">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
        <h2 id="lang-title" className="text-lg font-bold text-ink">Choose your language · Pilih bahasa</h2>
        <p className="mt-1 text-sm text-stone-600">You can change it later. · Bisa diganti kapan saja.</p>
        <div className="mt-5 grid gap-3">
          {[...OPTIONS].reverse().map((o) => (
            <button
              key={o.value}
              type="button"
              disabled={pending}
              autoFocus={o.value === "id"}
              className="btn-secondary justify-start gap-3 py-3 text-base"
              onClick={() => start(async () => { await setDashLocaleAction(o.value); setOpen(false); })}
            >
              <span className="rounded bg-olive-100 px-2 py-0.5 text-xs font-bold text-olive-800">{o.flag}</span>
              {DASH[o.value].langNames[o.value]}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Tombol kecil di header untuk mengganti bahasa dashboard. */
export function LanguageSwitch() {
  const locale = useLocale();
  const t = useDash();
  const [pending, start] = useTransition();
  return (
    <div role="group" aria-label={t.lang.switchLabel} className="flex overflow-hidden rounded-lg border border-stone-200 text-xs font-semibold">
      {OPTIONS.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={locale === o.value}
          disabled={pending || locale === o.value}
          onClick={() => start(() => setDashLocaleAction(o.value))}
          className={`px-2 py-1 ${locale === o.value ? "bg-olive-600 text-white" : "text-stone-600 hover:bg-stone-100"}`}
        >
          {o.flag}
        </button>
      ))}
    </div>
  );
}
