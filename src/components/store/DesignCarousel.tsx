"use client";

import { useEffect, useRef, useState } from "react";
import type { Design } from "@/lib/catalog";
import type { Locale } from "@/lib/format";
import ProductCard from "./ProductCard";

type Labels = { pause: string; play: string };

/** Kecepatan geser dalam piksel per detik (sekitar 0,6 piksel per frame pada 60 fps). */
const SPEED = 36;

/**
 * Pita desain yang terus bergeser pelan ke samping tanpa henti, seperti ban berjalan.
 * Daftar ditampilkan dua kali agar putarannya menyambung tanpa lompatan. Tetap bisa digeser/diseret
 * dengan jari, berhenti saat kursor di atasnya atau saat disentuh, punya tombol Jeda,
 * dan diam bila "kurangi gerakan" aktif.
 */
export default function DesignCarousel({ items, locale, now, labels }: { items: Design[]; locale: Locale; now: number; labels: Labels }) {
  const track = useRef<HTMLDivElement>(null);
  const hold = useRef(false);
  const [stopped, setStopped] = useState(false);
  const [reduced, setReduced] = useState(true);
  const resume = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    const m = matchMedia("(prefers-reduced-motion: reduce)");
    const f = () => setReduced(m.matches);
    f();
    m.addEventListener("change", f);
    return () => m.removeEventListener("change", f);
  }, []);

  useEffect(() => {
    const el = track.current!;
    let frame = 0;
    let last = 0;
    let pos = el.scrollLeft;
    const step = (t: number) => {
      const dt = last ? Math.min(t - last, 64) : 0;
      last = t;
      const half = el.scrollWidth / 2;
      if (hold.current || stopped || reduced) {
        pos = el.scrollLeft; // ikuti posisi bila pengunjung menggeser sendiri
      } else {
        pos += (SPEED * dt) / 1000;
        if (pos >= half) pos -= half;
        el.scrollLeft = pos;
      }
      // Bila digeser manual melewati salinan, lompat diam-diam ke posisi yang sama di salinan pertama.
      if (el.scrollLeft >= half) { el.scrollLeft -= half; pos = el.scrollLeft; }
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [stopped, reduced]);

  const pause = () => { clearTimeout(resume.current); hold.current = true; };
  const release = (delay: number) => { clearTimeout(resume.current); resume.current = setTimeout(() => { hold.current = false; }, delay); };

  const row = (copy: boolean) => (
    <ul className="flex shrink-0 gap-6 pr-6 sm:gap-8 sm:pr-8" aria-hidden={copy || undefined} inert={copy || undefined}>
      {items.map((d) => (
        <li key={d.slug} className="w-[62vw] max-w-[19rem] shrink-0 sm:w-[17rem]">
          <ProductCard d={d} locale={locale} now={now} />
        </li>
      ))}
    </ul>
  );

  return (
    <div data-sf-marquee>
      <div
        ref={track}
        className="sf-track -mx-4 flex overflow-x-auto px-4 pb-10 pt-2 [mask-image:linear-gradient(90deg,transparent,#000_6%,#000_94%,transparent)] sm:-mx-6"
        onPointerEnter={(e) => { if (e.pointerType === "mouse") pause(); }}
        onPointerLeave={(e) => { if (e.pointerType === "mouse") release(0); }}
        onPointerDown={(e) => { if (e.pointerType !== "mouse") pause(); }}
        onPointerUp={(e) => { if (e.pointerType !== "mouse") release(2000); }}
        onPointerCancel={() => release(2000)}
        onTouchEnd={() => release(2000)}
        onFocus={pause}
        onBlur={() => release(0)}
      >
        {row(false)}
        {row(true)}
      </div>
      {!reduced && (
        <p className="text-center">
          <button type="button" onClick={() => setStopped((v) => !v)} data-sf-toggle className="rounded-full px-4 py-2 text-xs font-semibold text-olive-700 ring-1 ring-olive-800/10 hover:bg-white">
            {stopped ? labels.play : labels.pause}
          </button>
        </p>
      )}
    </div>
  );
}
