"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { rsvpAction } from "@/app/u/actions";

type Choice = "hadir" | "tidak";
const LABEL: Record<Choice, string> = { hadir: "Hadir", tidak: "Tidak Hadir" };

export default function RsvpButtons({ mode, token, initial }: { mode: "live" | "preview"; token?: string; initial: "belum" | Choice }) {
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
        setError("Koneksi bermasalah. Jawaban belum tersimpan, silakan coba lagi.");
      } finally {
        busy.current = false;
      }
    });
  }

  if (answer !== "belum") {
    return (
      <div role="status" className="rounded-xl border border-olive-200 bg-olive-50 px-4 py-4 text-center">
        <p className="font-serif text-xl font-semibold text-olive-700">Terima kasih!</p>
        <p className="mt-1 text-sm text-stone-700">
          Jawaban Anda: <strong>{LABEL[answer]}</strong>
          {answer === "hadir" ? ". Kami menantikan kehadiran Anda." : ". Terima kasih atas doa dan kabarnya."}
        </p>
        {mode === "preview" && (
          <button type="button" className="mt-3 text-xs font-medium text-olive-700 underline" onClick={() => setAnswer("belum")}>
            Ulangi pratinjau (tidak disimpan)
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
          {pending ? "Menyimpan…" : "Hadir"}
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => choose("tidak")}
          className="min-h-12 flex-1 rounded-full border border-gold-500 bg-ivory-50 px-6 py-3 text-base font-semibold text-gold-700 transition hover:bg-ivory-100 disabled:opacity-60"
        >
          Tidak Hadir
        </button>
      </div>
      {mode === "preview" && <p className="mt-2 text-xs text-stone-500">Mode pratinjau: jawaban tidak disimpan.</p>}
      {error && (
        <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
