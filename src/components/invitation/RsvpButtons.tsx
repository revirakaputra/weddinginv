"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { rsvpAction } from "@/app/u/actions";
import type { Locale } from "@/lib/format";
import { guestT } from "@/lib/i18n/guest";

type Choice = "hadir" | "tidak";

export default function RsvpButtons({ mode, token, initial, locale }: { mode: "live" | "preview"; token?: string; initial: "belum" | Choice; locale: Locale }) {
  const t = guestT(locale);
  const [answer, setAnswer] = useState<"belum" | Choice>(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const busy = useRef(false);
  const router = useRouter();

  function choose(c: Choice) {
    if (busy.current || answer !== "belum") return;
    setError(null);
    if (mode === "preview") {
      setAnswer(c);
      return;
    }
    busy.current = true;
    start(async () => {
      try {
        const res = await rsvpAction(token!, c);
        if (res.ok) setAnswer(res.rsvp);
        else {
          setError(res.message);
          if (res.reason === "locked" || res.reason === "invalid") router.refresh();
        }
      } catch {
        setError(t.offline);
      } finally {
        busy.current = false;
      }
    });
  }

  if (answer !== "belum") {
    return (
      <div role="status" className="rounded-xl border border-olive-200 bg-olive-50 px-4 py-4 text-center">
        <p className="font-serif text-xl font-semibold text-olive-700">{t.thanks}</p>
        <p className="mt-1 text-sm text-stone-700">
          {t.yourAnswer} <strong>{t.rsvp[answer]}</strong>
          {answer === "hadir" ? t.seeYou : t.thanksNote}
        </p>
        {mode === "preview" && (
          <button type="button" className="mt-3 text-xs font-medium text-olive-700 underline" onClick={() => setAnswer("belum")}>
            {t.replay}
          </button>
        )}
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          disabled={pending}
          onClick={() => choose("hadir")}
          className="min-h-12 flex-1 rounded-full bg-olive-600 px-6 py-3 text-base font-semibold text-white shadow-sm transition hover:bg-olive-700 disabled:opacity-60"
        >
          {pending ? t.saving : t.rsvp.hadir}
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => choose("tidak")}
          className="min-h-12 flex-1 rounded-full border border-gold-500 bg-ivory-50 px-6 py-3 text-base font-semibold text-gold-700 transition hover:bg-ivory-100 disabled:opacity-60"
        >
          {t.rsvp.tidak}
        </button>
      </div>
      {mode === "preview" && <p className="mt-2 text-xs text-stone-500">{t.previewNote}</p>}
      {error && (
        <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
