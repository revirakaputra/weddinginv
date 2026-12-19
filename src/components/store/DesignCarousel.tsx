"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Design } from "@/lib/catalog";
import type { Locale } from "@/lib/format";
import ProductCard from "./ProductCard";
import Icon from "./Icon";

type Labels = { prev: string; next: string; goTo: string /* "{n}" = nomor slide */; pause: string; play: string };

/**
 * Carousel desain yang berjalan sendiri: geser native (swipe di HP), maju otomatis tiap beberapa detik,
 * berhenti sementara saat disentuh/diarahkan kursor/difokus, berhenti total bila pengguna menekan jeda,
 * dan tidak berjalan sendiri bila "kurangi gerakan" aktif.
 */
export default function DesignCarousel({ items, locale, now, labels, interval = 3800 }: { items: Design[]; locale: Locale; now: number; labels: Labels; interval?: number }) {
  const track = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(0);
  const [hold, setHold] = useState(false);
  const [stopped, setStopped] = useState(false);
  const [reduced, setReduced] = useState(true);
  const n = items.length;

  useEffect(() => {
    const m = matchMedia("(prefers-reduced-motion: reduce)");
    const f = () => setReduced(m.matches);
    f();
    m.addEventListener("change", f);
    return () => m.removeEventListener("change", f);
  }, []);

  // Slide yang paling dekat ke tengah dianggap aktif.
  useEffect(() => {
    const el = track.current!;
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.i));
    }, { root: el, threshold: 0.6 });
    el.querySelectorAll<HTMLElement>("[data-i]").forEach((li) => io.observe(li));
    return () => io.disconnect();
  }, [n]);

  const go = useCallback((k: number) => {
    const el = track.current!;
    const li = el.querySelector<HTMLElement>(`[data-i="${((k % n) + n) % n}"]`);
    if (li) el.scrollTo({ left: li.offsetLeft - (el.clientWidth - li.clientWidth) / 2, behavior: reduced ? "auto" : "smooth" });
  }, [n, reduced]);

  useEffect(() => {
    if (n < 2 || hold || stopped || reduced) return;
    const id = setTimeout(() => go(active + 1), interval);
    return () => clearTimeout(id);
  }, [active, n, hold, stopped, reduced, interval, go]);

  const user = (k: number) => { setStopped(true); go(k); };

  return (
    <div
      className="relative"
      data-sf-carousel
      onMouseEnter={() => setHold(true)}
      onMouseLeave={() => setHold(false)}
      onFocus={() => setHold(true)}
      onBlur={() => setHold(false)}
      onPointerDown={() => setHold(true)}
      onPointerUp={() => setTimeout(() => setHold(false), 2500)}
      onKeyDown={(e) => { if (e.key === "ArrowLeft") user(active - 1); if (e.key === "ArrowRight") user(active + 1); }}
    >
      <ul ref={track} aria-roledescription="carousel" className="sf-track -mx-4 flex snap-x snap-mandatory gap-5 overflow-x-auto px-[18%] pb-10 pt-2 sm:gap-8 sm:px-[30%] lg:px-[36%]">
        {items.map((d, k) => (
          <li key={d.slug} data-i={k} data-active={k === active ? "" : undefined} aria-roledescription="slide" aria-label={`${k + 1} / ${n}`}
            className="sf-slide w-[64%] shrink-0 snap-center sm:w-[40%] lg:w-[28%]">
            <ProductCard d={d} locale={locale} now={now} />
          </li>
        ))}
      </ul>
      {n > 1 && (
        <div className="flex items-center justify-center gap-4">
          <button type="button" onClick={() => user(active - 1)} aria-label={labels.prev} className="flex h-11 w-11 items-center justify-center rounded-full text-olive-800 ring-1 ring-olive-800/15 transition hover:bg-white"><Icon name="left" /></button>
          <div className="flex items-center gap-2">
            {items.map((d, k) => (
              <button key={d.slug} type="button" onClick={() => user(k)} aria-label={labels.goTo.replace("{n}", String(k + 1))} aria-current={k === active}
                className={`h-1.5 rounded-full transition-all duration-500 ${k === active ? "w-7 bg-olive-800" : "w-1.5 bg-gold-300 hover:bg-gold-500"}`} />
            ))}
          </div>
          <button type="button" onClick={() => user(active + 1)} aria-label={labels.next} className="flex h-11 w-11 items-center justify-center rounded-full text-olive-800 ring-1 ring-olive-800/15 transition hover:bg-white"><Icon name="right" /></button>
          {!reduced && (
            <button type="button" onClick={() => setStopped((v) => !v)} className="text-xs font-semibold text-olive-700 hover:underline">
              {stopped ? labels.play : labels.pause}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
