"use client";

// Latar foto penuh Sinema Kita. Tiap bagian punya foto sendiri; foto berganti saat bagiannya sampai di tengah
// layar (diukur dari posisi gulir, karena di dalam bingkai aplikasi lain margin IntersectionObserver diabaikan).
// Titik fokus tiap foto dijaga di tengah layar untuk ukuran layar apa pun. Foto tidak pernah di-zoom atau digeser.
import { useEffect, useRef, type ReactNode } from "react";
import { focusPosition } from "@/lib/focus";

export type Backdrop = { url: string | null; focusX: number; focusY: number; scrim: "top" | "bottom" | "soft" | "deep"; blur?: boolean };

export default function SinemaStage({ backdrops, children }: { backdrops: Backdrop[]; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const layers = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current, box = layers.current;
    if (!el || !box) return;
    el.closest(".theme-sinema")?.classList.add("sk-js");
    const bgs = [...box.querySelectorAll<HTMLDivElement>(".sk-bg")];
    const imgs = bgs.map((b) => b.querySelector("img"));

    const place = () => {
      const W = box.clientWidth, H = box.clientHeight;
      imgs.forEach((im, i) => {
        if (!im || !im.naturalWidth) return;
        const p = focusPosition(im.naturalWidth, im.naturalHeight, W, H, backdrops[i].focusX, backdrops[i].focusY);
        im.style.objectPosition = `${p.x}% ${p.y}%`;
      });
    };
    imgs.forEach((im) => {
      if (!im) return;
      const done = () => { im.classList.add("loaded"); place(); };
      if (im.complete && im.naturalWidth) done(); else im.addEventListener("load", done, { once: true });
    });

    const secs = [...el.querySelectorAll<HTMLElement>("[data-sk-slot]")];
    let current = -1, raf = 0;
    const pick = () => {
      raf = 0;
      const mid = window.innerHeight / 2;
      let slot = secs.length ? Number(secs[0].dataset.skSlot) : 0;
      for (const s of secs) if (s.getBoundingClientRect().top <= mid) slot = Number(s.dataset.skSlot);
      if (slot === current) return;
      current = slot;
      bgs.forEach((b, i) => b.classList.toggle("on", i === slot));
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(pick); };
    const onResize = () => { place(); pick(); };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    pick();

    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("sk-in"); io.unobserve(e.target); } }), { threshold: 0.15 });
    el.querySelectorAll("[data-sk-in]").forEach((n) => io.observe(n));
    return () => { window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onResize); io.disconnect(); if (raf) cancelAnimationFrame(raf); };
  }, [backdrops]);

  return (
    <div ref={root}>
      <div className="sk-bgs" ref={layers} aria-hidden="true">
        {backdrops.map((b, i) => (
          <div key={i} className={`sk-bg${b.url ? "" : " sk-plain"}${b.blur ? " sk-blur" : ""}${i === 0 ? " on" : ""}`} data-scrim={b.scrim}>
            {b.url && <img src={b.url} alt="" decoding="async" loading={i < 2 ? "eager" : "lazy"} />}
          </div>
        ))}
      </div>
      {children}
    </div>
  );
}
