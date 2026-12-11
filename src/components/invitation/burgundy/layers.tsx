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
type Placement = { src: string; style: React.CSSProperties; flip?: string; origin: string; depth: number; sway: [number, number]; dur: number };

function placements(cfg: EntranceConfig, variant: "entrance" | "page"): Placement[] {
  const big = variant === "entrance" ? "clamp(150px, 36vw, 430px)" : "clamp(130px, 30vw, 360px)";
  const branch = variant === "entrance" ? "clamp(110px, 26vw, 360px)" : "clamp(110px, 24vw, 320px)";
  return [
    { src: cfg.assets.flowerLeft, style: { left: "-5%", bottom: "-4%", width: big }, origin: "0% 100%", depth: 1.6, sway: [-2.5, 2.5], dur: 6.5 },
    { src: cfg.assets.flowerRight, style: { right: "-5%", bottom: "-4%", width: big }, origin: "100% 100%", depth: 1.8, sway: [2.8, -2.2], dur: 7.8 },
    { src: cfg.assets.branch, style: { left: "-6%", top: "-3%", width: branch }, flip: "scaleY(-1)", origin: "0% 0%", depth: 1, sway: [-3, 2], dur: 5.6 },
    { src: cfg.assets.branch, style: { right: "-6%", top: "-3%", width: branch }, flip: "scale(-1, -1)", origin: "100% 0%", depth: 1.1, sway: [3, -2.4], dur: 8.6 },
  ];
}

export function BotanicalLayer({ variant, cfg = BURGUNDY, className = "" }: { variant: "entrance" | "page"; cfg?: EntranceConfig; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const items = placements(cfg, variant);
  useEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion()) return;
    const ctx = gsap.context(() => {
      el.querySelectorAll<HTMLElement>("[data-sway]").forEach((node, i) => {
        const [a, b] = items[i].sway;
        gsap.fromTo(node, { rotation: a, y: 0 }, { rotation: b, y: rand(5, 14) * (i % 2 ? -1 : 1), x: rand(-8, 8), duration: items[i].dur, ease: "sine.inOut", repeat: -1, yoyo: true, delay: i * 0.7 });
      });
    }, el);
    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div ref={ref} className={`bd-botanical ${className}`} aria-hidden>
      {items.map((p, i) => (
        <div key={i} data-depth={p.depth} data-flower={i < 2 ? (i === 0 ? "left" : "right") : i === 2 ? "tl" : "tr"} className="bd-flower" style={p.style}>
          <div data-sway style={{ transformOrigin: p.origin }}>
            <img src={p.src} alt="" style={{ width: "100%", height: "auto", transform: p.flip }} />
          </div>
        </div>
      ))}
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
