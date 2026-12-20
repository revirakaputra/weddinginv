"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { activateInvitationAction, openInvitationAction } from "@/app/u/actions";
import { guestT } from "@/lib/i18n/guest";
import type { Locale } from "@/lib/format";
import { Booth, Strip } from "./BilikParts";
import { Camera, Print } from "../kamera-instan/InstanParts";

// Animasi hanya menyala setelah JavaScript jalan; tanpa JS semua isi tetap terlihat.
// Setiap bagian [data-bf] mendapat kelas bf-in sekali saat pertama terlihat.
export function BilikMotion({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    el.classList.add("bf-on");
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("bf-in");
        observer.unobserve(entry.target);
      }
    }, { threshold: 0.2 });
    el.querySelectorAll("[data-bf]").forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, []);
  return <div ref={root}>{children}</div>;
}

const OPEN_MS = 1100;
const SHOT_GAP = 1000;
const MUTE_KEY = "bf-mute";

// Bunyi rana kamera dibuat langsung dengan Web Audio (dua ketukan mekanis pendek), tanpa file suara.
export function shutter(ctx: AudioContext) {
  const t0 = ctx.currentTime + 0.01;
  const len = Math.floor(ctx.sampleRate * 0.05);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  const hit = (at: number, freq: number, gain: number) => {
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const band = ctx.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = freq;
    band.Q.value = 0.9;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, at);
    g.gain.exponentialRampToValueAtTime(0.001, at + 0.05);
    src.connect(band).connect(g).connect(ctx.destination);
    src.start(at);
  };
  hit(t0, 3200, 0.9);
  hit(t0 + 0.075, 1900, 0.6);
  const thump = ctx.createOscillator();
  const tg = ctx.createGain();
  thump.frequency.setValueAtTime(140, t0);
  thump.frequency.exponentialRampToValueAtTime(60, t0 + 0.06);
  tg.gain.setValueAtTime(0.25, t0);
  tg.gain.exponentialRampToValueAtTime(0.001, t0 + 0.07);
  thump.connect(tg).connect(ctx.destination);
  thump.start(t0);
  thump.stop(t0 + 0.08);
}

function SoundIcon({ muted }: { muted: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M4 9h4l5-4v14l-5-4H4z" />
      {muted ? <path d="M17 9l5 6M22 9l-5 6" /> : <path d="M17 8.5a5 5 0 0 1 0 7M19.5 6a8.5 8.5 0 0 1 0 12" />}
    </svg>
  );
}

const reducedMotion = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

export default function BilikEntrance({ couple, salutation, locale, date, stripDate, token, children, variant = "booth" }: {
  couple: readonly [string, string]; salutation: string; locale: Locale; date: string | null; stripDate: string | null; token?: string; children?: ReactNode;
  /** "booth" = bilik foto, empat jepretan; "instant" = kamera instan, satu jepretan dan satu cetakan besar. */
  variant?: "booth" | "instant";
}) {
  const copy = guestT(locale);
  const en = locale === "en";
  const router = useRouter();
  const [phase, setPhase] = useState<"closed" | "opening" | "open">("closed");
  // Sampul: menunggu ketukan, lalu empat jepretan (kilat + bunyi rana), lalu strip selesai tercetak.
  const [step, setStep] = useState<"idle" | "shoot" | "done">("idle");
  const [shot, setShot] = useState(0);
  const [muted, setMuted] = useState(false);
  const [error, setError] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const pending = useRef(false);
  const audio = useRef<AudioContext | null>(null);
  const mutedRef = useRef(false);
  useEffect(() => () => { timers.current.forEach(clearTimeout); audio.current?.close().catch(() => {}); }, []);
  useEffect(() => {
    const m = localStorage.getItem(MUTE_KEY) === "1";
    mutedRef.current = m;
    setMuted(m);
    // Tamu yang meminta gerak dikurangi langsung melihat strip jadi. Pratinjau (tanpa token) tetap beranimasi.
    if (token && reducedMotion()) setStep("done");
  }, [token]);

  function toggleMute(event: React.MouseEvent) {
    event.stopPropagation();
    const m = !mutedRef.current;
    mutedRef.current = m;
    setMuted(m);
    localStorage.setItem(MUTE_KEY, m ? "1" : "0");
  }

  function start() {
    if (step !== "idle") return;
    setStep("shoot");
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      audio.current = new AC();
      audio.current.resume().catch(() => {});
    } catch { audio.current = null; }
    const shots = variant === "instant" ? 1 : 4;
    for (let i = 1; i <= shots; i++) {
      timers.current.push(setTimeout(() => {
        setShot(i);
        if (audio.current && !mutedRef.current) shutter(audio.current);
      }, 350 + (i - 1) * SHOT_GAP));
    }
    timers.current.push(setTimeout(() => setStep("done"), variant === "instant" ? 3600 : 350 + shots * SHOT_GAP));
  }

  async function open(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    pending.current = true;
    setPhase("opening");
    setError(false);
    const wait = new Promise<void>((resolve) => { timers.current.push(setTimeout(resolve, OPEN_MS)); });
    try {
      const [activation] = await Promise.all([token ? activateInvitationAction(token) : null, wait]);
      if (token) {
        router.refresh();
        if (!activation?.ok) throw new Error("Invitation unavailable");
      } else {
        setPhase("open");
        window.scrollTo(0, 0);
      }
    } catch {
      setError(true);
      setPhase("closed");
      pending.current = false;
    }
  }

  if (phase === "open") return <>{children}</>;
  const [a, b] = couple;
  return (
    <div className={`bf-cover bf-on ${variant === "instant" ? "ki-cover" : ""} ${phase === "opening" ? "bf-opening" : ""}`} data-step={step} data-preview={token ? undefined : ""}
      onClick={step === "idle" ? start : undefined}>
      <noscript><style>{".bf-cover[data-step] :is(.bf-printing,.ki-ejecting){transform:none!important}.bf-cover[data-step] .bf-bottom{opacity:1!important;visibility:visible!important}.bf-tap,.bf-mute{display:none!important}"}</style></noscript>
      <button type="button" className="bf-mute" onClick={toggleMute} aria-pressed={muted} aria-label={muted ? (en ? "Turn sound on" : "Nyalakan suara") : (en ? "Mute" : "Matikan suara")}>
        <SoundIcon muted={muted} />
      </button>
      <div className="bf-top">
        <p className="bf-kicker">{copy.kicker}</p>
        <h1 className="bf-names">
          <span>{a}</span>
          {b && <span className="bf-amp">&amp;</span>}
          {b && <span>{b}</span>}
        </h1>
      </div>
      {variant === "instant"
        ? <Camera a={a} b={b}><Print state="blank" a={a} b={b} date={stripDate} className="ki-ejecting" /></Camera>
        : <Booth><Strip state="blank" a={a} b={b} date={stripDate} className="bf-printing" style={{ ["--p" as string]: shot }} /></Booth>}
      <div className="bf-bottom">
        {date && <p className="bf-date">{date}</p>}
        <p className="bf-guest">{salutation}</p>
        <form action={token ? openInvitationAction : undefined} onSubmit={open} className="bf-open">
          {token && <input type="hidden" name="token" value={token} />}
          <button type="submit" disabled={phase === "opening" || step !== "done"}>{phase === "opening" ? copy.opening : copy.open}</button>
        </form>
        {error && <p role="alert" className="bf-error">{en ? "The invitation could not be opened. Try again." : "Undangan belum bisa dibuka. Silakan coba lagi."}</p>}
      </div>
      {step === "idle" && <button type="button" className="bf-tap" onClick={(e) => { e.stopPropagation(); start(); }}>{en ? (variant === "instant" ? "Tap to take the photo" : "Tap to start the photo booth") : (variant === "instant" ? "Ketuk untuk memotret" : "Ketuk untuk mulai berfoto")}</button>}
      {shot > 0 && step === "shoot" && <div key={shot} className="bf-camflash" aria-hidden="true" />}
      <div className="bf-whiteout" aria-hidden="true" />
    </div>
  );
}
