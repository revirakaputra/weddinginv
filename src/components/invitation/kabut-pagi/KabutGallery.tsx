"use client";

// Foto kecil di bagian galeri. Foto penuh berganti tiap 4,2 detik selama bagian ini tampil, sampai tamu mengetuk.
import { useEffect, useRef, useState } from "react";

export default function KabutGallery({ photos, slot, label }: { photos: { url: string }[]; slot: number; label: string }) {
  const [i, setI] = useState(0);
  const touched = useRef(false);
  const active = useRef(false);
  const show = (n: number) => { setI(n); window.dispatchEvent(new CustomEvent("kp-gallery", { detail: n })); };
  useEffect(() => {
    const onSlot = (e: Event) => { active.current = (e as CustomEvent<number>).detail === slot; };
    window.addEventListener("kp-slot", onSlot);
    const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const t = calm ? 0 : window.setInterval(() => {
      if (active.current && !touched.current && !document.hidden) setI((n) => { const next = (n + 1) % photos.length; window.dispatchEvent(new CustomEvent("kp-gallery", { detail: next })); return next; });
    }, 4200);
    return () => { window.removeEventListener("kp-slot", onSlot); if (t) clearInterval(t); };
  }, [photos.length, slot]);
  return (
    <div className="kp-pick">
      {photos.map((p, n) => (
        <button key={n} type="button" aria-pressed={n === i} aria-label={`${label} ${n + 1}`} onClick={() => { touched.current = true; show(n); }}>
          <img src={p.url} alt="" loading="lazy" />
        </button>
      ))}
    </div>
  );
}
