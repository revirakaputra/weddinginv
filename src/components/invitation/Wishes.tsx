"use client";

import { useState, useTransition } from "react";
import { addWishAction } from "@/app/u/actions";
import type { Locale } from "@/lib/format";
import { GUEST_EXTRA } from "@/lib/i18n/guestExtra";

type W = { id: string; name: string; message: string; created_at: string };

export default function Wishes({ mode, token, from, initial, locale }: { mode: "live" | "preview"; token?: string; from: string; initial: W[]; locale: Locale }) {
  const t = GUEST_EXTRA[locale];
  const [list, setList] = useState<W[]>(initial);
  const [text, setText] = useState("");
  const [msg, setMsg] = useState<{ ok?: string; error?: string } | null>(null);
  const [pending, start] = useTransition();

  function send(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    if (!text.trim() || pending) return;
    if (mode === "preview") {
      // Pratinjau: tampilkan di daftar agar terlihat hasilnya, tetapi tidak disimpan.
      setList((l) => [{ id: `pratinjau-${Date.now()}`, name: from, message: text.trim(), created_at: new Date().toISOString() }, ...l]);
      setText("");
      setMsg({ ok: t.wishPreview });
      return;
    }
    start(async () => {
      try {
        const r = await addWishAction(token!, text);
        if (r.ok) {
          setList(r.wishes);
          setText("");
          setMsg({ ok: t.wishSent });
        } else setMsg({ error: r.error });
      } catch {
        setMsg({ error: t.offline });
      }
    });
  }

  const fmt = new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta" });

  return (
    <div className="space-y-4 text-left">
      <form onSubmit={send} className="space-y-2">
        <label htmlFor="wish" className="sr-only">{t.wishes}</label>
        <textarea id="wish" rows={3} maxLength={500} value={text} onChange={(e) => setText(e.target.value)} placeholder={t.wishPh}
          className="w-full rounded-xl border border-gold-300 bg-white/80 px-4 py-3 text-base text-ink placeholder:text-stone-400 focus:border-olive-500 focus:outline-none focus:ring-2 focus:ring-olive-200" />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-stone-500">{t.wishFrom(from)}</p>
          <button type="submit" disabled={pending || !text.trim()} className="min-h-11 rounded-full bg-olive-600 px-6 text-sm font-semibold text-white hover:bg-olive-700 disabled:opacity-50">
            {pending ? t.sending : t.send}
          </button>
        </div>
        {msg?.ok && <p role="status" className="text-sm text-olive-700">{msg.ok}</p>}
        {msg?.error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{msg.error}</p>}
      </form>
      <ul className="max-h-96 space-y-3 overflow-y-auto pr-1">
        {list.length === 0 && <li className="text-center text-sm italic text-stone-500">{t.noWishes}</li>}
        {list.map((w) => (
          <li key={w.id} className="rounded-xl border border-gold-300/60 bg-ivory-50/80 px-4 py-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="font-semibold text-olive-800 break-words">
                {w.name}
                {w.id.startsWith("pratinjau-") && <span className="ml-2 rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-stone-500">{t.previewTag}</span>}
              </p>
              <p className="text-[11px] text-stone-500">{fmt.format(new Date(w.created_at))}</p>
            </div>
            <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-stone-700 break-words">{w.message}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
