"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Icon from "./Icon";

export type Slide = { key: string; label: string; title: string; body: string; cta: { href: string; label: string }; cta2?: { href: string; label: string }; visual: React.ReactNode };
type Labels = { prev: string; next: string; goTo: string /* "{n}" = nomor slide */; pause: string; play: string };

/** Carousel banner: auto-geser, tombol prev/next, titik halaman, swipe, jeda saat berinteraksi, hormati reduced-motion. */
export default function HeroCarousel({ slides, labels, interval = 6000 }: { slides: Slide[]; labels: Labels; interval?: number }) {
  const n = slides.length;
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false); // jeda sementara (hover/fokus/sentuh)
  const [stopped, setStopped] = useState(false); // dihentikan pengguna
  const [reduced, setReduced] = useState(false);
  const start = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const m = window.matchMedia("(prefers-reduced-motion: reduce)");
    const f = () => setReduced(m.matches);
    f();
    m.addEventListener("change", f);
    return () => m.removeEventListener("change", f);
  }, []);

  const go = useCallback((k: number) => setI(((k % n) + n) % n), [n]);

  useEffect(() => {
    if (n < 2 || paused || stopped || reduced) return;
    const id = setTimeout(() => go(i + 1), interval);
    return () => clearTimeout(id);
  }, [i, n, paused, stopped, reduced, interval, go]);

  const user = (k: number) => { setStopped(true); go(k); };

  if (n === 0) return null;
  return (
    <section
      aria-roledescription="carousel"
      aria-label="Banner"
      className="relative overflow-hidden rounded-3xl border border-gold-300/60 bg-gradient-to-br from-ivory-100 via-ivory-50 to-olive-50"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onKeyDown={(e) => { if (n > 1 && e.key === "ArrowLeft") user(i - 1); if (n > 1 && e.key === "ArrowRight") user(i + 1); }}
      onPointerDown={(e) => { start.current = { x: e.clientX, y: e.clientY }; }}
      onPointerUp={(e) => {
        const s = start.current;
        start.current = null;
        if (!s || n < 2) return;
        const dx = e.clientX - s.x;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.clientY - s.y)) user(dx < 0 ? i + 1 : i - 1);
      }}
    >
      <div className={`flex touch-pan-y ${reduced ? "" : "transition-transform duration-700 ease-out"}`} style={{ transform: `translateX(-${i * 100}%)` }} aria-live={stopped || reduced ? "polite" : "off"}>
        {slides.map((s, k) => (
          <div key={s.key} role="group" aria-roledescription="slide" aria-label={`${k + 1} / ${n}`} aria-hidden={k !== i} inert={k !== i} className="grid w-full shrink-0 items-center gap-6 px-6 py-8 sm:px-10 md:grid-cols-[1.1fr_1fr] md:py-10 lg:px-14">
            <div className="order-2 text-center md:order-1 md:text-left">
              {s.label && <p className="text-xs font-semibold uppercase tracking-[0.3em] text-gold-600">{s.label}</p>}
              <h2 className="mt-3 font-serif text-4xl italic leading-tight text-olive-800 sm:text-5xl">{s.title}</h2>
              {s.body && <p className="mx-auto mt-4 max-w-md text-stone-700 md:mx-0">{s.body}</p>}
              <div className="mt-6 flex flex-wrap justify-center gap-3 md:justify-start">
                <a href={s.cta.href} className="btn-primary rounded-full px-6 py-2.5">{s.cta.label}</a>
                {s.cta2 && <a href={s.cta2.href} className="btn-secondary rounded-full px-6 py-2.5">{s.cta2.label}</a>}
              </div>
            </div>
            <div className="order-1 flex h-56 items-center justify-center sm:h-72 md:order-2 md:h-[22rem]">{s.visual}</div>
          </div>
        ))}
      </div>
      {n > 1 && (
        <>
          <button type="button" onClick={() => user(i - 1)} aria-label={labels.prev} className="absolute left-2 top-1/2 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/80 text-olive-800 shadow hover:bg-white sm:flex"><Icon name="left" /></button>
          <button type="button" onClick={() => user(i + 1)} aria-label={labels.next} className="absolute right-2 top-1/2 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/80 text-olive-800 shadow hover:bg-white sm:flex"><Icon name="right" /></button>
          <div className="absolute inset-x-0 bottom-3 flex items-center justify-center gap-2">
            {slides.map((s, k) => (
              <button key={s.key} type="button" onClick={() => user(k)} aria-label={labels.goTo.replace("{n}", String(k + 1))} aria-current={k === i} className={`h-2 rounded-full transition-all ${k === i ? "w-6 bg-olive-700" : "w-2 bg-olive-200 hover:bg-olive-400"}`} />
            ))}
            {!reduced && (
              <button type="button" onClick={() => setStopped((v) => !v)} className="ml-2 rounded-full px-2 text-[0.65rem] font-semibold uppercase tracking-wider text-olive-700 hover:underline">
                {stopped ? labels.play : labels.pause}
              </button>
            )}
          </div>
        </>
      )}
    </section>
  );
}
