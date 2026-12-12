"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

/** Pop-up promo saat pertama kali membuka situs (sekali per sesi browser). Diatur penjual di /admin/toko. */
export default function PromoPopup(p: { title: string; body: string; code: string; cta: string; closeLabel: string; copiedLabel: string; useLabel: string; version: string }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  const key = `promo-dilihat:${p.version}`;

  useEffect(() => {
    try {
      if (sessionStorage.getItem(key)) return;
    } catch {}
    const id = setTimeout(() => setOpen(true), 700);
    return () => clearTimeout(id);
  }, [key]);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  function close() {
    try {
      sessionStorage.setItem(key, "1");
    } catch {}
    setOpen(false);
  }

  return (
    <dialog
      ref={ref}
      onClose={close}
      onClick={(e) => { if (e.target === ref.current) close(); }}
      aria-labelledby="promo-title"
      className="m-auto w-[min(92vw,26rem)] rounded-3xl border border-gold-300 bg-ivory-50 p-0 text-center shadow-2xl backdrop:bg-black/50"
    >
      <div className="relative px-6 pb-7 pt-9">
        <button type="button" onClick={close} aria-label={p.closeLabel} className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full text-stone-500 hover:bg-stone-100">✕</button>
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-gold-600">Promo</p>
        <h2 id="promo-title" className="mt-2 font-serif text-3xl italic leading-tight text-olive-800">{p.title}</h2>
        <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-stone-700">{p.body}</p>
        {p.code && (
          <button
            type="button"
            onClick={() => { navigator.clipboard?.writeText(p.code).then(() => setCopied(true)).catch(() => {}); }}
            className="mx-auto mt-5 block rounded-xl border-2 border-dashed border-gold-500 px-6 py-3 font-mono text-2xl font-bold tracking-widest text-gold-700"
            aria-label={`${p.useLabel}: ${p.code}`}
          >
            {p.code}
          </button>
        )}
        {copied && <p role="status" className="mt-2 text-xs text-olive-700">{p.copiedLabel}</p>}
        <Link href="/desain" onClick={close} className="btn-primary mt-6 w-full rounded-full py-3">{p.cta}</Link>
      </div>
    </dialog>
  );
}
