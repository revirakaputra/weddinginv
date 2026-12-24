"use client";

// Pembuka Sinema Kita: satu foto diam (foto pertama) dengan nama di atas dan tombol "Buka undangan" di bawah.
// Tidak ada zoom atau geser; setelah diketuk hanya memudar. Di halaman tamu, ketukan juga mengaktifkan undangan.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { activateInvitationAction } from "@/app/u/actions";
import type { Locale } from "@/lib/format";
import { focusPosition } from "@/lib/focus";
import { Coupled, isLong, Sprig } from "./SinemaParts";

const WORDS = {
  id: { kicker: "The Wedding of", dear: "Kepada Yth. Bapak/Ibu/Saudara/i", open: "Buka undangan", opening: "Membuka…", error: "Undangan belum bisa dibuka. Silakan coba lagi." },
  en: { kicker: "The Wedding of", dear: "Dear", open: "Open invitation", opening: "Opening…", error: "The invitation could not be opened. Try again." },
} as const;

export default function SinemaOpening({ couple, date, salutation, locale, photo, token, children }: {
  couple: readonly [string, string]; date: string | null; salutation: string; locale: Locale;
  photo: { url: string; focusX: number; focusY: number } | null; token?: string; children?: ReactNode;
}) {
  const w = WORDS[locale];
  const router = useRouter();
  const box = useRef<HTMLDivElement>(null);
  const img = useRef<HTMLImageElement>(null);
  const [state, setState] = useState<"closed" | "opening" | "gone" | "hidden">("closed");
  const [error, setError] = useState(false);
  const [a, b] = couple;
  // Wajah di bagian atas foto (titik fokus di atas): nama ikut turun ke bawah agar wajah tidak tertutup tulisan.
  const namesBelow = !!photo && photo.focusY < 55;
  const names = (
    <>
      <p className="sk-kicker">{w.kicker}</p>
      <h1 className={`sk-name${isLong(a, b) ? " sk-long" : ""}`}><Coupled a={a} b={b} /></h1>
      {date && <p className="sk-date">{date}</p>}
    </>
  );

  useEffect(() => {
    if (state === "hidden") return;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, [state]);

  useEffect(() => {
    const im = img.current, el = box.current;
    if (!im || !el || !photo) return;
    const place = () => {
      if (!im.naturalWidth) return;
      const p = focusPosition(im.naturalWidth, im.naturalHeight, el.clientWidth, el.clientHeight, photo.focusX, photo.focusY);
      im.style.objectPosition = `${p.x}% ${p.y}%`;
      im.classList.add("loaded");
    };
    if (im.complete) place(); else im.addEventListener("load", place, { once: true });
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [photo]);

  async function open() {
    if (state !== "closed") return;
    setError(false);
    // Musik boleh mulai karena ini sentuhan pengguna; pemutar musik mendengarkan sentuhan pertama.
    if (!token) {
      setState("gone");
      window.scrollTo(0, 0);
      setTimeout(() => setState("hidden"), 1200);
      return;
    }
    setState("opening");
    try {
      const r = await activateInvitationAction(token);
      if (!r?.ok) throw new Error("unavailable");
      router.refresh();
    } catch {
      setError(true);
      setState("closed");
    }
  }

  return (
    <>
      {state !== "hidden" && (
        <div ref={box} className={`sk-open${photo ? "" : " sk-plain"}${namesBelow ? " sk-names-below" : ""}${state === "gone" ? " sk-gone" : ""}`}>
          {photo && <img ref={img} src={photo.url} alt="" decoding="async" />}
          <div className="sk-open-top sk-text">
            <Sprig />
            {!namesBelow && names}
          </div>
          <div className="sk-open-bot sk-text">
            {namesBelow && <div className="sk-open-names">{names}</div>}
            <div className="sk-guest"><p>{w.dear}</p><b>{salutation}</b></div>
            <button type="button" className="sk-pill" onClick={open} disabled={state === "opening"}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="m4 7 8 6 8-6" /></svg>
              {state === "opening" ? w.opening : w.open}
            </button>
            {error && <p role="alert" className="sk-err">{w.error}</p>}
          </div>
        </div>
      )}
      {children}
    </>
  );
}
