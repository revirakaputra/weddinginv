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
      className="sf-glow relative -mx-4 overflow-hidden px-4 sm:-mx-6 sm:px-6"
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
          <div key={s.key} role="group" aria-roledescription="slide" aria-label={`${k + 1} / ${n}`} aria-hidden={k !== i} inert={k !== i} className="grid w-full shrink-0 items-center gap-10 px-1 py-10 sm:px-4 md:grid-cols-[1.05fr_1fr] md:py-16 lg:py-20">
            <div className="order-2 text-center md:order-1 md:text-left">
              <h2 className="sf-display mx-auto max-w-[13ch] text-[2.9rem] sm:text-6xl md:mx-0 lg:text-[5rem]">{s.title}</h2>
              {s.body && <p className="mx-auto mt-5 max-w-[42ch] text-[1.05rem] leading-relaxed text-stone-700 md:mx-0">{s.body}</p>}
              <div className="mt-8 flex flex-wrap justify-center gap-3 md:justify-start">
                <a href={s.cta.href} className="btn-ink">{s.cta.label}</a>
                {s.cta2 && <a href={s.cta2.href} className="btn-line">{s.cta2.label}</a>}
              </div>
              {s.label && <p className="mt-8 text-sm text-stone-600">{s.label}</p>}
            </div>
            <div className="order-1 flex h-64 items-center justify-center sm:h-80 md:order-2 md:h-[26rem]">{s.visual}</div>
          </div>
        ))}
      </div>
      {n > 1 && (
        <>
          <button type="button" onClick={() => user(i - 1)} aria-label={labels.prev} className="absolute left-2 top-1/2 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/70 text-olive-800 ring-1 ring-olive-800/10 backdrop-blur-sm hover:bg-white sm:flex"><Icon name="left" /></button>
          <button type="button" onClick={() => user(i + 1)} aria-label={labels.next} className="absolute right-2 top-1/2 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/70 text-olive-800 ring-1 ring-olive-800/10 backdrop-blur-sm hover:bg-white sm:flex"><Icon name="right" /></button>
          <div className="absolute inset-x-0 bottom-3 flex items-center justify-center gap-2">
            {slides.map((s, k) => (
              <button key={s.key} type="button" onClick={() => user(k)} aria-label={labels.goTo.replace("{n}", String(k + 1))} aria-current={k === i} className={`h-2 rounded-full transition-all ${k === i ? "w-6 bg-olive-800" : "w-2 bg-gold-300 hover:bg-gold-500"}`} />
            ))}
            {!reduced && (
              <button type="button" onClick={() => setStopped((v) => !v)} className="ml-2 rounded-full px-2 text-xs font-semibold uppercase tracking-wider text-olive-700 hover:underline">
                {stopped ? labels.play : labels.pause}
              </button>
            )}
          </div>
        </>
      )}
    </section>
  );
}
