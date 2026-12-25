"use client";

// Latar foto penuh Kabut Pagi: satu lapisan per bagian (bagian galeri punya beberapa foto). Foto berganti dengan
// memudar saat bagiannya sampai di tengah layar, dihitung dari posisi gulir (di dalam bingkai aplikasi lain margin
// IntersectionObserver diabaikan). Titik fokus tiap foto dijaga di tengah layar. Foto tidak pernah di-zoom/digeser.
import { useEffect, useRef, type ReactNode } from "react";
import { focusPosition } from "@/lib/focus";

export type KabutPhoto = { url: string; focusX: number; focusY: number };

export default function KabutStage({ layers, children }: { layers: (KabutPhoto | KabutPhoto[] | null)[]; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current, bgBox = box.current;
    if (!el || !bgBox) return;
    el.closest(".theme-kabut")?.classList.add("kp-js");
    const slots = [...bgBox.children] as HTMLDivElement[];
    const imgs = [...bgBox.querySelectorAll<HTMLImageElement>("img[data-fx]")];
    const place = () => {
      const W = bgBox.clientWidth, H = bgBox.clientHeight;
      for (const im of imgs) {
        if (!im.naturalWidth) continue;
        const p = focusPosition(im.naturalWidth, im.naturalHeight, W, H, Number(im.dataset.fx), Number(im.dataset.fy));
        im.style.objectPosition = `${p.x}% ${p.y}%`;
      }
    };
    imgs.forEach((im) => {
      const done = () => { im.classList.add("loaded"); place(); };
      if (im.complete && im.naturalWidth) done(); else im.addEventListener("load", done, { once: true });
    });

    const secs = [...el.querySelectorAll<HTMLElement>("[data-kp-slot]")];
    let current = -1, raf = 0;
    const pick = () => {
      raf = 0;
      const mid = window.innerHeight / 2;
      let slot = secs.length ? Number(secs[0].dataset.kpSlot) : 0;
      for (const s of secs) if (s.getBoundingClientRect().top <= mid) slot = Number(s.dataset.kpSlot);
      if (slot === current) return;
      current = slot;
      slots.forEach((b, i) => b.classList.toggle("on", i === slot));
      window.dispatchEvent(new CustomEvent("kp-slot", { detail: slot }));
    };
    // Bagian galeri: foto kecil memilih foto penuh mana yang tampil.
    const onGallery = (e: Event) => {
      const i = (e as CustomEvent<number>).detail;
      bgBox.querySelectorAll<HTMLDivElement>("[data-kp-multi] > .kp-bg").forEach((s, n) => s.classList.toggle("on", n === i));
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(pick); };
    const onResize = () => { place(); pick(); };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    window.addEventListener("kp-gallery", onGallery);
    pick();

    const io = new IntersectionObserver((es) => es.forEach((x) => { if (x.isIntersecting) { x.target.classList.add("in"); io.unobserve(x.target); } }), { threshold: 0.15 });
    el.querySelectorAll("[data-kp-in],.kp-rule,.kp-vert").forEach((n) => io.observe(n));
    return () => {
      window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onResize); window.removeEventListener("kp-gallery", onGallery);
      io.disconnect(); if (raf) cancelAnimationFrame(raf);
    };
  }, [layers]);

  const img = (p: KabutPhoto, eager: boolean) => <img src={p.url} alt="" data-fx={p.focusX} data-fy={p.focusY} decoding="async" loading={eager ? "eager" : "lazy"} />;
  return (
    <div ref={root}>
      <div className="kp-bgs" ref={box} aria-hidden="true">
        {layers.map((l, i) => Array.isArray(l) ? (
          <div key={i} className={`kp-bg${i === 0 ? " on" : ""}`} data-kp-multi="">
            {l.map((p, n) => <div key={n} className={`kp-bg${n === 0 ? " on" : ""}`}>{img(p, false)}</div>)}
          </div>
        ) : (
          <div key={i} className={`kp-bg${l ? "" : " kp-plain"}${i === 0 ? " on" : ""}`}>{l && img(l, i < 2)}</div>
        ))}
      </div>
      {children}
    </div>
  );
}
