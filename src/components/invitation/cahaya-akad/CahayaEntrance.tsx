"use client";

// Pembuka Cahaya Akad: tamu mengetuk "Bismillah", cahaya pagi muncul dari celah tengah, dua daun pintu gading
// berayun ke dalam, kamera maju pelan, lalu cahaya memenuhi layar dan undangan terbuka. Sekitar 5 detik, bisa dilewati.
// Pintu 3D memakai perspektif CSS; HP yang lemah atau tanpa dukungan 3D memakai versi 2D (daun pintu bergeser).

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { activateInvitationAction } from "@/app/u/actions";
import { guestT } from "@/lib/i18n/guest";
import type { Locale } from "@/lib/format";
import { Door } from "./CahayaParts";

const WORDS = {
  id: { kicker: "Walimatul 'Ursy", tap: "Bismillah", hint: "Ketuk untuk membuka undangan", skip: "Lewati", error: "Undangan belum bisa dibuka. Silakan coba lagi." },
  en: { kicker: "Walimatul 'Ursy", tap: "Bismillah", hint: "Tap to open the invitation", skip: "Skip", error: "The invitation could not be opened. Try again." },
} as const;

/** Waktu tiap tahap (milidetik sejak diketuk). */
const T = { swing: 900, push: 1300, flood: 3600, done: 5200 };

export function use2D() {
  useEffect(() => {
    const nav = navigator as Navigator & { deviceMemory?: number };
    const weak = (nav.hardwareConcurrency ?? 8) <= 2 || (nav.deviceMemory ?? 8) <= 2;
    const no3d = !(window.CSS?.supports?.("transform-style", "preserve-3d"));
    if (weak || no3d || /[?&]2d\b/.test(location.search)) document.documentElement.classList.add("ca-2d");
  }, []);
}

export default function CahayaEntrance({ couple, salutation, locale, token, children }: {
  couple: readonly [string, string]; salutation: string; locale: Locale; token?: string; children?: ReactNode;
}) {
  const w = WORDS[locale];
  const copy = guestT(locale);
  const router = useRouter();
  const [stage, setStage] = useState<"closed" | "seam" | "swing" | "push" | "flood" | "open">("closed");
  const [error, setError] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const activation = useRef<Promise<{ ok: boolean } | null> | null>(null);
  const finishing = useRef(false);
  use2D();
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const [a, b] = couple;

  async function finish() {
    if (finishing.current) return;
    finishing.current = true;
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setStage("flood");
    if (!token) {
      timers.current.push(setTimeout(() => { setStage("open"); window.scrollTo(0, 0); }, 700));
      return;
    }
    try {
      const r = await (activation.current ?? activateInvitationAction(token));
      if (!r?.ok) throw new Error("Invitation unavailable");
      router.refresh();
    } catch {
      setError(true);
      setStage("closed");
      finishing.current = false;
      activation.current = null;
    }
  }

  function open() {
    if (stage !== "closed") return;
    setError(false);
    // Tamu yang memilih gerak minimal langsung masuk lewat cahaya, tanpa ayunan pintu (pratinjau tetap bergerak).
    const reduced = !!token && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (token) activation.current = activateInvitationAction(token).catch(() => null);
    if (reduced) { finish(); return; }
    setStage("seam");
    timers.current.push(
      setTimeout(() => setStage("swing"), T.swing),
      setTimeout(() => setStage("push"), T.push),
      setTimeout(() => setStage("flood"), T.flood),
      setTimeout(finish, T.done),
    );
  }

  if (stage === "open") return <>{children}</>;
  const at = ["seam", "swing", "push", "flood"].indexOf(stage);
  const cls = ["ca-cover", at >= 0 && "ca-run", at >= 1 && "ca-swing", at >= 2 && "ca-push"].filter(Boolean).join(" ");
  return (
    <>
      <div className={cls} data-stage={stage}>
        <div className="ca-top">
          <span className="ca-kicker">{w.kicker}</span>
          <h1 className="ca-cover-names">
            {a}{b && <> <i className="ca-amp">&amp;</i> {b}</>}
          </h1>
        </div>
        <div className="ca-scene">
          <div className="ca-stage"><Door /><div className="ca-glow" /></div>
        </div>
        <div className="ca-bottom">
          <p className="ca-guest">{copy.dear}<b>{salutation}</b></p>
          <button type="button" className="ca-tap" onClick={open} disabled={stage !== "closed"}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M12 3l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.3 6.8 19l1-5.8-4.2-4.1 5.8-.8z" /></svg>
            {w.tap}
          </button>
          {error ? <p role="alert" className="ca-error">{w.error}</p> : <p className="ca-hint">{w.hint}</p>}
        </div>
      </div>
      <div className={`ca-flood${at >= 3 ? " ca-on" : ""}`} aria-hidden="true" />
      <button type="button" className={`ca-skip${at >= 0 && at < 3 ? " ca-on" : ""}`} onClick={finish}>{w.skip}</button>
    </>
  );
}
