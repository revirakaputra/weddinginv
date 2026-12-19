"use client";

import { useState } from "react";
import PhoneMockup from "./PhoneMockup";
import Icon from "./Icon";

type Labels = { mobile: string; gallery: string; showImage: string /* "{n}" = nomor gambar */; previewOf: string };

/** Area pratinjau: undangan asli di bingkai HP (dimuat saat dipilih), gambar bawaan, dan galeri dari penjual. */
export default function DesignGallery({ name, live, art, images, labels }: { name: string; live: string; art: React.ReactNode; images: string[]; labels: Labels }) {
  const [sel, setSel] = useState(0); // 0 = HP (live), 1 = gambar bawaan, 2.. = galeri
  const [loaded, setLoaded] = useState(false);
  const thumbs = 2 + images.length;
  return (
    <div>
      <div className="flex aspect-[4/5] items-center justify-center overflow-hidden border-y sf-rule p-4 sm:aspect-[5/5]">
        {sel === 0 && (
          <PhoneMockup className="h-full">
            <div className="relative h-full w-full">
              {!loaded && <div className="absolute inset-0">{art}</div>}
              <iframe src={live} title={labels.previewOf} loading="lazy" onLoad={() => setLoaded(true)} className="relative h-full w-full border-0" />
            </div>
          </PhoneMockup>
        )}
        {sel === 1 && <div className="sf-plate aspect-[4/5] h-full"><div className="h-full w-full overflow-hidden">{art}</div></div>}
        {sel >= 2 && <img src={images[sel - 2]} alt={`${name} ${sel - 1}`} className="max-h-full w-auto object-contain shadow-[0_10px_22px_-14px_rgba(47,42,34,0.45)]" />}
      </div>
      <ul className="mt-3 flex gap-2 overflow-x-auto pb-1" aria-label={labels.gallery}>
        {Array.from({ length: thumbs }, (_, k) => (
          <li key={k} className="shrink-0">
            <button
              type="button"
              onClick={() => setSel(k)}
              aria-label={k === 0 ? labels.mobile : labels.showImage.replace("{n}", String(k))}
              aria-pressed={sel === k}
              className={`flex h-16 w-14 items-center justify-center overflow-hidden rounded-[3px] border bg-[#fffdf7] text-xs font-semibold text-olive-800 ${sel === k ? "border-olive-800 shadow-[inset_0_0_0_1px_var(--color-olive-800)]" : "border-olive-800/20 hover:border-olive-800/50"}`}
            >
              {k === 0 ? <Icon name="phone" className="h-5 w-5" /> : k === 1 ? <span className="pointer-events-none h-full w-full">{art}</span> : <img src={images[k - 2]} alt="" loading="lazy" className="h-full w-full object-cover" />}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
