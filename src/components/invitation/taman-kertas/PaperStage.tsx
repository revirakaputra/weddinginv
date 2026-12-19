"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { activateInvitationAction, openInvitationAction } from "@/app/u/actions";
import type { Locale } from "@/lib/format";
import { guestT } from "@/lib/i18n/guest";

export type StageScene = { open: (instant: boolean, done: () => void) => void; close: () => void; scroll: (p: number) => void; dispose: () => void };
const SCENES = {
  "taman-kertas": () => import("./scene").then((m) => m.createPaperGarden),
  "malam-lentera": () => import("../malam-lentera/scene").then((m) => m.createLanternNight),
  "gapura-bali": () => import("../gapura-bali/scene").then((m) => m.createBaliGate),
  "wayang-kulit": () => import("../wayang-kulit/scene").then((m) => m.createShadowPlay),
  "tirai-beludru": () => import("../velvet/scene").then((m) => m.createVelvetBallroom),
};
export type SceneName = keyof typeof SCENES;
const CLASS: Record<SceneName, string> = { "taman-kertas": "tk", "malam-lentera": "tk ml", "gapura-bali": "tk gb", "wayang-kulit": "tk wk", "tirai-beludru": "tk theme-velvet" };

/** "Kurangi Gerakan" di HP tamu: kamera tidak terbang masuk, tetapi gerak lembut di dalam adegan tetap jalan. */
const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** token: sampul tamu (tombol mengaktifkan link). live: undangan sudah terbuka, tanpa sampul. */
export default function PaperStage({ scene = "taman-kertas", couple, salutation, date, note, locale, token, live = false, children }: {
  scene?: SceneName;
  couple: readonly [string, string]; salutation: string; date?: ReactNode; note?: string; locale: Locale; token?: string; live?: boolean; children?: ReactNode;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const hero = useRef<HTMLElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const garden = useRef<StageScene | null>(null);
  const loading = useRef<Promise<void> | null>(null);
  const opened = useRef(live); // Sampul sudah dilewati; adegan yang terlambat dimuat langsung tampil terbuka.
  const [calm, setCalm] = useState(false);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [phase, setPhase] = useState<"closed" | "opening" | "open">(live ? "open" : "closed");
  const [error, setError] = useState(false);
  const router = useRouter();
  const t = guestT(locale);

  useEffect(() => {
    let cancelled = false;
    setCalm(!!token && reducedMotion());
    loading.current = SCENES[scene]().then((create) => {
      if (cancelled || !canvas.current) return;
      garden.current = create(canvas.current);
      if (opened.current) garden.current.open(true, () => {});
      setStatus("ready");
    }).catch(() => { if (!cancelled) setStatus("failed"); });
    return () => { cancelled = true; garden.current?.dispose(); garden.current = null; };
  }, [live, scene, token]);

  useEffect(() => {
    if (phase !== "open") return;
    if (!live) title.current?.focus({ preventScroll: true });
    const update = () => {
      const el = hero.current;
      if (!el) return;
      const p = Math.min(1, Math.max(0, scrollY / Math.max(1, el.offsetHeight - innerHeight)));
      garden.current?.scroll(p);
      el.style.setProperty("--p", String(p));
    };
    update();
    addEventListener("scroll", update, { passive: true });
    return () => removeEventListener("scroll", update);
  }, [phase, live]);

  async function open(event: FormEvent) {
    event.preventDefault();
    if (phase !== "closed") return;
    setPhase("opening");
    setError(false);
    const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    // Halaman tamu menghormati pengaturan "kurangi gerakan" (pembukaan langsung, dengan tombol "Buka dengan animasi").
    // Pratinjau (tanpa token: dashboard client, toko) selalu memutar animasi, karena tujuannya melihat desainnya.
    const instant = !!token && reducedMotion() && submitter?.value !== "animasi";
    // Sinyal lambat: tunggu adegan selesai dimuat supaya pembukaannya tidak terlewat, paling lama 8 detik.
    const animation = Promise.race([loading.current, new Promise((done) => setTimeout(done, 8000))]).then(() => {
      opened.current = true;
      const stage = garden.current;
      return stage ? new Promise<void>((done) => stage.open(instant, done)) : undefined;
    });
    try {
      const [activation] = await Promise.all([token ? activateInvitationAction(token) : null, animation]);
      if (!token) { setPhase("open"); return; }
      if (!activation?.ok) fail();
      router.refresh(); // Server menampilkan undangan (atau status link terbaru).
    } catch {
      fail();
    }
  }
  function fail() {
    opened.current = false;
    garden.current?.close();
    setError(true);
    setPhase("closed");
  }
  function replay() {
    scrollTo({ top: 0, behavior: "instant" });
    opened.current = false;
    garden.current?.close();
    hero.current?.style.setProperty("--p", "0");
    setPhase("closed");
  }

  const [a, b] = couple;
  const long = `${a}${b}`.length > 18;
  const label = <><span>{a}</span>{b && <> <span>&amp; {b}</span></>}</>; // Baris hanya patah di antara dua nama.
  return (
    <div className={CLASS[scene]} lang={locale} data-long={long} data-phase={phase} data-status={status} data-preview={token ? undefined : ""}>
      <section className="tk-hero" ref={hero}>
        <div className="tk-view">
          <canvas ref={canvas} aria-hidden="true" />
          {phase !== "open" && (
            <div className="tk-cover">
              <div>
                <p>{t.kicker}</p>
                <h1 className="tk-names">{label}</h1>
              </div>
              <div>
                <p>{t.dear} {salutation}</p>
                <form action={token ? openInvitationAction : undefined} onSubmit={open}>
                  {token && <input type="hidden" name="token" value={token} />}
                  <button type="submit" disabled={phase === "opening"}>{phase === "opening" ? t.opening : t.open}</button>
                  {calm && phase === "closed" && <button type="submit" value="animasi" className="tk-motion">{locale === "id" ? "Buka dengan animasi" : "Open with animation"}</button>}
                </form>
                {note && <small>{note}</small>}
                {error && <p role="alert">{locale === "id" ? "Undangan belum terbuka. Silakan coba lagi." : "The invitation did not open. Please try again."}</p>}
              </div>
            </div>
          )}
          {phase === "open" && (
            <div className="tk-title">
              <p>{t.kicker}</p>
              <h1 className="tk-names" ref={title} tabIndex={-1}>{label}</h1>
              {date && <div>{date}</div>}
            </div>
          )}
        </div>
      </section>
      {phase === "open" && (
        <>
          {children}
          {!live && <div className="tk-replay"><button type="button" onClick={replay}>{locale === "id" ? "Putar ulang pembukaan" : "Replay the opening"}</button></div>}
        </>
      )}
    </div>
  );
}
