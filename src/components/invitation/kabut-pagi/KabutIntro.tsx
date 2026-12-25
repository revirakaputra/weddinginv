"use client";

// Intro Kabut Pagi: satu foto diam dengan kabut putih di bawah. Label, nama, tanggal, sapaan tamu dan tombol muncul
// berurutan (sekitar 2 detik) setelah foto siap, paling lambat 1,5 detik. Ketuk di mana saja atau "Lewati" untuk
// langsung ke akhir. "Buka undangan" hanya memudarkan intro; di halaman tamu sekaligus mengaktifkan undangan.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { activateInvitationAction } from "@/app/u/actions";
import type { Locale } from "@/lib/format";
import { focusPosition } from "@/lib/focus";
import type { KabutPhoto } from "./KabutStage";

const WORDS = {
  id: { label: "Undangan pernikahan", dear: "Kepada Yth.", open: "Buka undangan", opening: "Membuka…", skip: "Lewati", error: "Undangan belum bisa dibuka. Silakan coba lagi." },
  en: { label: "Wedding invitation", dear: "Dear", open: "Open invitation", opening: "Opening…", skip: "Skip", error: "The invitation could not be opened. Try again." },
} as const;

export default function KabutIntro({ names, long, date, salutation, locale, photo, token, children }: {
  names: ReactNode; long: boolean; date: string | null; salutation: string; locale: Locale; photo: KabutPhoto | null; token?: string; children?: ReactNode;
}) {
  const w = WORDS[locale];
  const router = useRouter();
  const box = useRef<HTMLDivElement>(null);
  const img = useRef<HTMLImageElement>(null);
  const [phase, setPhase] = useState<"wait" | "run" | "done">("wait");
  const [state, setState] = useState<"closed" | "opening" | "gone" | "hidden">("closed");
  const [error, setError] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    if (state === "hidden") return;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, [state]);

  useEffect(() => {
    const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    let started = false;
    const start = () => {
      if (started) return;
      started = true;
      if (calm) { setPhase("done"); return; }
      setPhase("run");
      timer.current = setTimeout(() => setPhase("done"), 2250);
    };
    const im = img.current, el = box.current;
    const place = () => {
      if (!im || !el || !photo || !im.naturalWidth) return;
      const p = focusPosition(im.naturalWidth, im.naturalHeight, el.clientWidth, el.clientHeight, photo.focusX, photo.focusY);
      im.style.objectPosition = `${p.x}% ${p.y}%`;
      im.classList.add("loaded");
    };
    if (im) {
      if (im.complete && im.naturalWidth) { place(); start(); }
      else im.addEventListener("load", () => { place(); start(); }, { once: true });
    }
    const late = setTimeout(start, photo ? 1500 : 0);
    window.addEventListener("resize", place);
    return () => { clearTimeout(late); clearTimeout(timer.current); window.removeEventListener("resize", place); };
  }, [photo]);

  const finish = () => { clearTimeout(timer.current); setPhase("done"); };

  async function open() {
    if (state !== "closed") return;
    finish();
    setError(false);
    if (!token) {
      setState("gone");
      window.scrollTo(0, 0);
      setTimeout(() => setState("hidden"), 1050);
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
        <div ref={box} className={`kp-intro${phase === "run" ? " kp-run" : ""}${phase === "done" ? " kp-done" : ""}${state === "gone" ? " kp-gone" : ""}${photo ? "" : " kp-plain"}`}
          onClick={(e) => { if (phase === "run" && !(e.target as HTMLElement).closest("button")) finish(); }}>
          {photo && <img ref={img} src={photo.url} alt="" decoding="async" />}
          <div className="kp-face">
            <button type="button" className="kp-skip" onClick={finish}>{w.skip}</button>
            <div className="kp-front">
              <p className="kp-small kp-t kp-t1">{w.label}</p>
              <h1 className={`kp-name kp-t kp-t2${long ? " kp-long" : ""}`}>{names}</h1>
              {date && <p className="kp-t kp-t3">{date}</p>}
              <p className="kp-for kp-t kp-t4"><span>{w.dear}</span><b>{salutation}</b></p>
              <button type="button" className="kp-btn kp-t kp-t5" onClick={open} disabled={state === "opening"}>{state === "opening" ? w.opening : w.open}</button>
              {error && <p role="alert" className="kp-err">{w.error}</p>}
            </div>
          </div>
        </div>
      )}
      {children}
    </>
  );
}
