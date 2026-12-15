"use client";

// ScrollReveal + AnimatedTypography: animasi masuk untuk hero (setelah pintu terbuka) dan tiap bagian saat di-scroll.
// Bila GSAP gagal dimuat atau "kurangi animasi" aktif, semua konten tetap tampil apa adanya.
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { REVEAL_EVENT, reducedMotion } from "./config";

if (typeof window !== "undefined") gsap.registerPlugin(ScrollTrigger);

/** Teks bertopeng: isi naik dari balik garis bawahnya. */
export function MaskText({ children, className = "", as: Tag = "span" }: { children: React.ReactNode; className?: string; as?: "span" | "p" | "h1" }) {
  return (
    <Tag className={`bd-mask ${className}`}>
      <span data-mask-inner>{children}</span>
    </Tag>
  );
}

export default function ScrollReveal({ children, id }: { children: React.ReactNode; id?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root || reducedMotion()) return;
    const ctx = gsap.context(() => {
      // ---- Hero ----
      const hero = root.querySelector<HTMLElement>("[data-hero]");
      if (hero) {
        const masks = hero.querySelectorAll<HTMLElement>("[data-mask-inner]");
        const items = hero.querySelectorAll<HTMLElement>("[data-hero-item]");
        const photo = hero.querySelector<HTMLElement>("[data-hero-photo]");
        const waiting = !!document.querySelector(".bd-entrance");
        const heroTl = gsap.timeline({ paused: true });
        if (photo) heroTl.fromTo(photo, { autoAlpha: 0, scale: 1.08, clipPath: "inset(12% 12% 12% 12% round 999px 999px 24px 24px)" }, { autoAlpha: 1, scale: 1, clipPath: "inset(0% 0% 0% 0% round 999px 999px 24px 24px)", duration: 1.3, ease: "power3.out" }, 0);
        heroTl
          .fromTo(masks, { yPercent: 115 }, { yPercent: 0, duration: 1.1, ease: "power3.out", stagger: 0.14 }, 0.1)
          .fromTo(items, { autoAlpha: 0, y: 18, letterSpacing: "0.5em" }, { autoAlpha: 1, y: 0, letterSpacing: (_i, el: HTMLElement) => el.dataset.ls ?? "normal", duration: 1, ease: "power2.out", stagger: 0.1 }, 0.35);
        if (waiting) {
          gsap.set(masks, { yPercent: 115 });
          gsap.set(items, { autoAlpha: 0 });
          if (photo) gsap.set(photo, { autoAlpha: 0 });
          const go = () => heroTl.play();
          window.addEventListener(REVEAL_EVENT + ":start", go, { once: true });
          window.addEventListener(REVEAL_EVENT, go, { once: true });
        } else {
          heroTl.play();
        }
      }

      // ---- Bagian-bagian di bawah ----
      root.querySelectorAll<HTMLElement>("[data-sections] section, [data-reveal]").forEach((sec) => {
        const kids = Array.from(sec.children) as HTMLElement[];
        const title = sec.querySelector<HTMLElement>("h2");
        const tl = gsap.timeline({ scrollTrigger: { trigger: sec, start: "top 82%", once: true } });
        if (title) tl.fromTo(title, { clipPath: "inset(0 0 100% 0)", y: 24 }, { clipPath: "inset(0 0 0% 0)", y: 0, duration: 0.9, ease: "power3.out" }, 0);
        tl.fromTo(kids.filter((k) => k !== title), { autoAlpha: 0, y: 28 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: "power2.out", stagger: 0.1 }, 0.15);
        // Isi berderet (cerita cinta, rekening, hitung mundur) muncul berurutan.
        const list = sec.querySelectorAll<HTMLElement>("ol > li, .grid > div, [data-stagger] > *");
        if (list.length) gsap.fromTo(list, { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.7, ease: "power2.out", stagger: 0.12, scrollTrigger: { trigger: list[0], start: "top 88%", once: true } });
      });

      // Penutup: perlahan menjauh (zoom-out).
      const closing = root.querySelector<HTMLElement>("[data-closing]");
      if (closing) gsap.fromTo(closing, { scale: 1.08 }, { scale: 1, ease: "none", scrollTrigger: { trigger: closing, start: "top bottom", end: "bottom bottom", scrub: 1 } });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <div ref={ref} id={id} tabIndex={id ? -1 : undefined} className="bd-content">
      {children}
    </div>
  );
}
