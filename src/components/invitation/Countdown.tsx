"use client";

import { useEffect, useState } from "react";

/** target: "YYYY-MM-DDTHH:MM" waktu lokal acara; offsetMin: selisih zona waktu acara dari UTC (menit). */
export default function Countdown({ target, offsetMin, units, started }: { target: string; offsetMin: number; units: { d: string; h: string; m: string; s: string }; started: string }) {
  const end = Date.parse(target + ":00Z") - offsetMin * 60000;
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  if (now === null) return <div className="h-20" aria-hidden />;
  const left = Math.max(0, end - now);
  if (left === 0) return <p className="font-serif text-xl italic text-olive-700">{started}</p>;
  const parts = [
    [Math.floor(left / 86400000), units.d],
    [Math.floor(left / 3600000) % 24, units.h],
    [Math.floor(left / 60000) % 60, units.m],
    [Math.floor(left / 1000) % 60, units.s],
  ] as const;
  return (
    <div className="grid grid-cols-4 gap-2 sm:gap-3" role="timer" aria-live="off">
      {parts.map(([n, label]) => (
        <div key={label} className="rounded-xl border border-gold-300/80 bg-ivory-50/80 px-1 py-3">
          <p className="font-serif text-3xl font-semibold tabular-nums text-olive-800 sm:text-4xl">{String(n).padStart(2, "0")}</p>
          <p className="mt-1 text-[11px] uppercase tracking-widest text-stone-500">{label}</p>
        </div>
      ))}
    </div>
  );
}
