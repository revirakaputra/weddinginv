"use client";

import { useState, useTransition } from "react";
import { setInvitationLocaleAction } from "@/app/dashboard/actions";
import type { Locale } from "@/lib/format";
import { useDash } from "./Locale";

export default function InvitationLanguage({ value }: { value: Locale }) {
  const t = useDash();
  const [cur, setCur] = useState<Locale>(value);
  const [msg, setMsg] = useState<{ ok?: string; error?: string } | null>(null);
  const [pending, start] = useTransition();
  function choose(l: Locale) {
    if (l === cur) return;
    const prev = cur;
    setCur(l);
    setMsg(null);
    start(async () => {
      const r = await setInvitationLocaleAction(l);
      if (r.error) setCur(prev);
      setMsg(r);
    });
  }
  return (
    <section className="card space-y-3 p-5" aria-labelledby="inv-lang">
      <div>
        <h2 id="inv-lang" className="font-bold text-ink">{t.invLang.title}</h2>
        <p className="text-sm text-stone-600">{t.invLang.body}</p>
      </div>
      <div role="radiogroup" aria-labelledby="inv-lang" className="flex flex-wrap gap-2">
        {(["id", "en"] as const).map((l) => (
          <button key={l} type="button" role="radio" aria-checked={cur === l} disabled={pending} onClick={() => choose(l)}
            className={`rounded-lg border px-4 py-2 text-sm font-medium ${cur === l ? "border-olive-600 bg-olive-600 text-white" : "border-stone-200 text-stone-700 hover:bg-stone-100"}`}>
            {t.langNames[l]}
          </button>
        ))}
      </div>
      {msg?.ok && <p role="status" className="text-sm text-olive-700">{msg.ok}</p>}
      {msg?.error && <p role="alert" className="text-sm text-red-700">{msg.error}</p>}
    </section>
  );
}
