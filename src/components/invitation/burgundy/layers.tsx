"use client";

// Lapisan dekoratif tema Burgundy: latar parallax, bunga bergoyang, partikel emas, kelopak jatuh.
// Semuanya pointer-events:none, jadi tidak pernah menghalangi tombol atau teks.
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { BURGUNDY, isMobile, reducedMotion, type EntranceConfig } from "./config";

if (typeof window !== "undefined") gsap.registerPlugin(ScrollTrigger);

const rand = (a: number, b: number) => a + Math.random() * (b - a);

/** Gerak halus mengikuti mouse (desktop) untuk elemen [data-depth] di dalam root. */
export function useMouseParallax(root: React.RefObject<HTMLElement | null>, strength = 18) {
  useEffect(() => {
    const el = root.current;
    if (!el || reducedMotion() || !window.matchMedia("(pointer: fine)").matches) return;
    const targets = Array.from(el.querySelectorAll<HTMLElement>("[data-depth]")).map((t) => {
      const d = Number(t.dataset.depth) || 0;
      return { d, x: gsap.quickTo(t, "x", { duration: 1.2, ease: "power3.out" }), y: gsap.quickTo(t, "y", { duration: 1.2, ease: "power3.out" }) };
    });
    const onMove = (e: PointerEvent) => {
      const nx = e.clientX / window.innerWidth - 0.5;
      const ny = e.clientY / window.innerHeight - 0.5;
      for (const t of targets) {
        t.x(-nx * strength * t.d);
        t.y(-ny * strength * t.d * 0.6);
      }
    };
    window.addEventListener("pointermove", onMove);
    return () => window.removeEventListener("pointermove", onMove);
  }, [root, strength]);
}

// ---------- ParallaxBackground ----------
export function ParallaxBackground({ cfg = BURGUNDY }: { cfg?: EntranceConfig }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const img = ref.current?.querySelector("img");
    if (!img || reducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(img, { scale: 1.08 }, { scale: 1, duration: 28, ease: "sine.inOut", repeat: -1, yoyo: true });
      gsap.to(img, { yPercent: -4, ease: "none", scrollTrigger: { trigger: document.documentElement, start: 0, end: "max", scrub: 1.2 } });
    });
    return () => ctx.revert();
  }, []);
  return (
    <>
      <div ref={ref} className="bd-bg" aria-hidden>
        <img src={cfg.assets.backdrop} alt="" fetchPriority="high" />
      </div>
      <div className="bd-light" aria-hidden />
    </>
  );
}

// ---------- BotanicalLayer ----------
export function BotanicalLayer({ variant, cfg = BURGUNDY }: { variant: "entrance" | "page" | "closing"; cfg?: EntranceConfig }) {
  return (
    <div className={`bd-botanical bd-botanical--${variant}`} aria-hidden="true">
      <div className="bd-flower bd-flower--left"><img src={cfg.assets.floralSpray} alt="" /></div>
      <div className="bd-flower bd-flower--right"><img src={cfg.assets.floralSpray} alt="" /></div>
    </div>
  );
}

// ---------- GoldenParticles ----------
type Dot = { left: number; top: number; size: number; o: number; dur: number; rise: number; drift: number; depth: number };

export function GoldenParticles({ cfg = BURGUNDY }: { cfg?: EntranceConfig }) {
  const ref = useRef<HTMLDivElement>(null);
  const [dots, setDots] = useState<Dot[]>([]);
  useEffect(() => {
    if (reducedMotion()) return;
    const n = isMobile() ? cfg.particles.mobile : cfg.particles.desktop;
    setDots(Array.from({ length: n }, () => ({ left: rand(2, 98), top: rand(10, 100), size: rand(2, 6), o: rand(0.35, 0.9), dur: rand(7, 15), rise: rand(60, 220), drift: rand(-40, 40), depth: rand(0.4, 2) })));
  }, [cfg]);
  useEffect(() => {
    const el = ref.current;
    if (!el || !dots.length) return;
    const ctx = gsap.context(() => {
      el.querySelectorAll<HTMLElement>(".bd-particle").forEach((p, i) => {
        const d = dots[i];
        gsap.fromTo(p, { y: 0, x: 0, opacity: 0 }, { y: -d.rise, x: d.drift, opacity: d.o, duration: d.dur, ease: "sine.inOut", repeat: -1, yoyo: true, delay: rand(0, 4) });
      });
    }, el);
    return () => ctx.revert();
  }, [dots]);
  return (
    <div ref={ref} className="pointer-events-none absolute inset-0" aria-hidden>
      {dots.map((d, i) => (
        <span key={i} className="bd-particle" data-depth={d.depth} style={{ left: `${d.left}%`, top: `${d.top}%`, width: d.size, height: d.size, filter: d.depth < 0.8 ? "blur(1px)" : undefined }} />
      ))}
    </div>
  );
}

// ---------- FallingPetals ----------
const PETAL = "M12 1C17 5 20 11 17 18C15 22 9 22 7 18C4 11 7 5 12 1Z";
type Petal = { left: number; size: number; color: string; dur: number; delay: number; sway: number; blur: boolean };

export function FallingPetals({ cfg = BURGUNDY }: { cfg?: EntranceConfig }) {
  const ref = useRef<HTMLDivElement>(null);
  const [petals, setPetals] = useState<Petal[]>([]);
  useEffect(() => {
    if (reducedMotion()) return;
    const n = isMobile() ? cfg.petals.mobile : cfg.petals.desktop;
    const colors = ["#7a2636", "#651e2c", "#e9d3c2", "#b98282", "#f5e6d3"];
    setPetals(Array.from({ length: n }, (_, i) => ({ left: rand(0, 100), size: rand(10, 22), color: colors[i % colors.length], dur: rand(11, 20), delay: rand(0, 12), sway: rand(30, 90), blur: Math.random() < 0.35 })));
  }, [cfg]);
  useEffect(() => {
    const el = ref.current;
    if (!el || !petals.length) return;
    const ctx = gsap.context(() => {
      el.querySelectorAll<HTMLElement>(".bd-petal").forEach((p, i) => {
        const d = petals[i];
        gsap.fromTo(p, { y: 0, rotation: rand(0, 180) }, { y: "118vh", rotation: `+=${rand(180, 540)}`, duration: d.dur, ease: "none", repeat: -1, delay: d.delay });
        gsap.to(p, { x: d.sway, duration: d.dur / 4, ease: "sine.inOut", repeat: -1, yoyo: true });
      });
    }, el);
    return () => ctx.revert();
  }, [petals]);
  return (
    <div ref={ref} className="pointer-events-none absolute inset-0" aria-hidden>
      {petals.map((p, i) => (
        <svg key={i} className="bd-petal" viewBox="0 0 24 24" width={p.size} height={p.size} style={{ left: `${p.left}%`, opacity: 0.75, filter: p.blur ? "blur(1.5px)" : undefined }}>
          <path d={PETAL} fill={p.color} />
          <path d="M12 3C12 9 12 14 11 20" stroke="rgba(0,0,0,0.18)" strokeWidth="0.7" fill="none" />
        </svg>
      ))}
    </div>
  );
}
