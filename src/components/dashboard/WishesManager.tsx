"use client";

import { useTransition } from "react";
import { wishModAction } from "@/app/dashboard/actions";
import { formatWaktuIso } from "@/lib/format";
import { DASH_EXTRA } from "@/lib/i18n/dashExtra";
import { useLocale } from "./Locale";

type W = { id: string; name: string; message: string; hidden: number; created_at: string };

export default function WishesManager({ wishes, enabled }: { wishes: W[]; enabled: boolean }) {
  const l = useLocale();
  const t = DASH_EXTRA[l];
  const [pending, start] = useTransition();
  return (
    <section className="card space-y-3 p-4" aria-labelledby="wishes-h">
      <h2 id="wishes-h" className="font-bold text-ink">{t.wishes} ({wishes.length})</h2>
      {!enabled && <p className="text-sm text-amber-700">{t.wishesOff}</p>}
      {wishes.length === 0 ? (
        <p className="text-sm text-stone-500">{t.wishesEmpty}</p>
      ) : (
        <ul className={`divide-y divide-stone-100 ${pending ? "opacity-60" : ""}`}>
          {wishes.map((w) => (
            <li key={w.id} className="py-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-semibold text-ink">
                  {w.name} {w.hidden ? <span className="badge ml-1 bg-stone-100 text-stone-600">{t.hidden}</span> : null}
                </p>
                <p className="text-xs text-stone-500">{formatWaktuIso(w.created_at, l)}</p>
              </div>
              <p className="mt-1 whitespace-pre-line text-sm text-stone-700 break-words">{w.message}</p>
              <div className="mt-2 flex gap-3 text-xs font-semibold">
                <button type="button" className="text-olive-700 underline" onClick={() => start(() => wishModAction(w.id, w.hidden ? "show" : "hide"))}>
                  {w.hidden ? t.show : t.hide}
                </button>
                <button type="button" className="text-red-700 underline" onClick={() => { if (confirm(t.confirmDel)) start(() => wishModAction(w.id, "delete")); }}>
                  {t.del}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
