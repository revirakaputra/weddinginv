"use client";

// Gerak isi Cahaya Akad: bagian muncul saat digulir, langit berubah dari biru pucat subuh ke krem hangat,
// dan pintu penutup menutup sendiri, menyisakan satu garis cahaya.

import { useEffect, useRef, type ReactNode } from "react";
import { use2D } from "./CahayaEntrance";

export default function CahayaMotion({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  use2D();
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    el.classList.add("ca-on");
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("ca-in");
        observer.unobserve(entry.target);
      }
    }, { threshold: 0.25, rootMargin: "0px 0px -8% 0px" });
    el.querySelectorAll("[data-ca]").forEach((s) => observer.observe(s));
    const sky = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
      el.style.setProperty("--ca-day", Math.min(1, scrollY / max).toFixed(3));
    };
    sky();
    addEventListener("scroll", sky, { passive: true });
    return () => { observer.disconnect(); removeEventListener("scroll", sky); };
  }, []);
  return <div ref={root} className="ca-root">{children}</div>;
}
