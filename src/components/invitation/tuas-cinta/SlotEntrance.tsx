"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { activateInvitationAction, openInvitationAction } from "@/app/u/actions";
import { guestT } from "@/lib/i18n/guest";
import type { Locale } from "@/lib/format";
import { Confetti, Machine, type ReelSpin } from "./SlotParts";

const OPEN_MS = 1000;
const SPIN_MS = 2600;
const LOCKS = [1300, 1850, 2400];
const ROLL_MS = 85;
const MONTHS = ["JAN", "FEB", "MAR", "APR", "MEI", "JUN", "JUL", "AGU", "SEP", "OKT", "NOV", "DES"];
const LETTERS = "ABCDEFGHIJKLMNOPRSTUVWY";
const MUTE_KEY = "bf-mute";
const initial = (s: string) => [...s.trim()][0]?.toUpperCase() ?? "";

// "2027-03-05" -> ["05", "MAR", "2027"]
export function dateReels(ymd: string | null, locale: Locale): [string, string, string] {
  const m = ymd?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return ["♡", "♡", "♡"];
  const mon = new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "id-ID", { month: "short", timeZone: "UTC" })
    .format(new Date(Date.UTC(+m[1], +m[2] - 1, 1))).replace(".", "").toUpperCase().slice(0, 3);
  return [m[3], mon, m[1]];
}

// Bunyi dibuat dengan Web Audio: hentakan tuas, detak gulungan, dan denting saat berhenti.
function tone(ctx: AudioContext, at: number, freq: number, len: number, gain: number, type: OscillatorType = "sine") {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, at);
  g.gain.setValueAtTime(gain, at);
  g.gain.exponentialRampToValueAtTime(0.001, at + len);
  o.connect(g).connect(ctx.destination);
  o.start(at);
  o.stop(at + len + 0.02);
}
function playPull(ctx: AudioContext) {
  const t = ctx.currentTime + 0.01;
  tone(ctx, t, 110, 0.12, 0.35, "triangle");
  tone(ctx, t + 0.02, 70, 0.16, 0.3);
  // detak gulungan yang melambat
  let at = t + 0.15;
  while (at < t + 2.4) { tone(ctx, at, 1800 + Math.round(at * 10) % 2 * 300, 0.02, 0.05, "square"); at += 0.085; }
  // denting tiap gulungan berhenti
  [1.3, 1.85, 2.4].forEach((d, i) => tone(ctx, t + d, 1320 + i * 220, 0.35, 0.18));
}
function playWin(ctx: AudioContext) {
  const t = ctx.currentTime + 0.01;
  [1047, 1319, 1568, 2093].forEach((f, i) => tone(ctx, t + i * 0.09, f, 0.5, 0.14));
}

function SoundIcon({ muted }: { muted: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M4 9h4l5-4v14l-5-4H4z" />
      {muted ? <path d="M17 9l5 6M22 9l-5 6" /> : <path d="M17 8.5a5 5 0 0 1 0 7M19.5 6a8.5 8.5 0 0 1 0 12" />}
    </svg>
  );
}

export default function SlotEntrance({ couple, salutation, locale, date, eventDate, token, children }: {
  couple: readonly [string, string]; salutation: string; locale: Locale; date: string | null; eventDate: string | null; token?: string; children?: ReactNode;
}) {
  const copy = guestT(locale);
  const en = locale === "en";
  const router = useRouter();
  const [phase, setPhase] = useState<"closed" | "opening" | "open">("closed");
  // Tarik pertama: tanggal. Tarik kedua: inisial. Lalu tombol buka.
  const [step, setStep] = useState<"idle" | "spin1" | "date" | "spin2" | "done">("idle");
  const [muted, setMuted] = useState(false);
  const [tick, setTick] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const roller = useRef<ReturnType<typeof setInterval> | null>(null);
  const [error, setError] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const pending = useRef(false);
  const audio = useRef<AudioContext | null>(null);
  const mutedRef = useRef(false);
  useEffect(() => () => { timers.current.forEach(clearTimeout); if (roller.current) clearInterval(roller.current); audio.current?.close().catch(() => {}); }, []);

  function roll() {
    const t0 = Date.now();
    setElapsed(0);
    if (roller.current) clearInterval(roller.current);
    roller.current = setInterval(() => {
      const e = Date.now() - t0;
      setElapsed(e);
      setTick((n) => n + 1);
      if (e >= SPIN_MS && roller.current) { clearInterval(roller.current); roller.current = null; }
    }, ROLL_MS);
  }
  useEffect(() => {
    const m = localStorage.getItem(MUTE_KEY) === "1";
    mutedRef.current = m;
    setMuted(m);
    if (token && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) setStep("done");
  }, [token]);

  const [a, b] = couple;
  const dr = dateReels(eventDate, locale);
  const ini: [string, string, string] = [initial(a), "&", initial(b) || "♡"];
  const round = step === "spin1" || step === "date" ? 1 : step === "spin2" || step === "done" ? 2 : 0;
  const targets = round === 0 ? ["♡", "♡", "♡"] : round === 1 ? dr : ini;
  const rolling = step === "spin1" || step === "spin2";
  // Saat berputar: nilai acak yang masuk akal (tanggal / huruf), gulungan kiri berhenti lebih dulu.
  const shuffle = (i: number, n: number) => round === 1
    ? [String(1 + ((n * 7 + i * 3) % 28)).padStart(2, "0"), MONTHS[(n * 5 + i) % 12], String(2024 + ((n * 3 + i) % 7))][i]
    : [LETTERS[(n * 7 + i) % LETTERS.length], ["&", "♡", "+"][n % 3], LETTERS[(n * 11 + i * 5) % LETTERS.length]][i];
  const reels = targets.map((t, i) => {
    const locked = !rolling || elapsed >= LOCKS[i];
    return { value: locked ? t : shuffle(i, tick), state: !round ? "still" : locked ? "locked" : "rolling", tick: locked ? -1 : tick };
  }) as [ReelSpin, ReelSpin, ReelSpin];

  function sound(fn: (c: AudioContext) => void) {
    if (mutedRef.current) return;
    try {
      if (!audio.current) {
        const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        audio.current = new AC();
      }
      audio.current.resume().catch(() => {});
      fn(audio.current);
    } catch { /* tanpa suara */ }
  }

  function pull() {
    if (step === "idle") {
      setStep("spin1");
      roll();
      sound(playPull);
      timers.current.push(setTimeout(() => setStep("date"), SPIN_MS));
    } else if (step === "date") {
      setStep("spin2");
      roll();
      sound(playPull);
      timers.current.push(setTimeout(() => { setStep("done"); sound(playWin); }, SPIN_MS));
    }
  }

  function toggleMute(event: React.MouseEvent) {
    event.stopPropagation();
    const m = !mutedRef.current;
    mutedRef.current = m;
    setMuted(m);
    localStorage.setItem(MUTE_KEY, m ? "1" : "0");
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
  const canPull = step === "idle" || step === "date";
  const prompt = step === "idle" ? (en ? "Pull the lever" : "Tarik tuasnya") : step === "date" ? (en ? "Pull once more" : "Tarik sekali lagi") : null;
  return (
    <div className={`bf-cover bf-on tc-cover ${phase === "opening" ? "bf-opening" : ""}`} data-step={step} data-preview={token ? undefined : ""}>
      <noscript><style>{".tc-cover .bf-bottom{opacity:1!important;visibility:visible!important}.bf-tap,.bf-mute,.tc-lever button{display:none!important}"}</style></noscript>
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
      <Machine names={en ? "Save the Date" : "Simpan Tanggalnya"} reels={reels} pulling={step === "spin1" || step === "spin2"}
        lever={<button type="button" onClick={pull} disabled={!canPull} aria-label={prompt ?? (en ? "Lever" : "Tuas")}><span className="tc-rod" /><span className="tc-knob" /></button>}>
        {step === "done" && <Confetti />}
      </Machine>
      {prompt && <button type="button" className="bf-tap tc-prompt" onClick={pull}>{prompt}</button>}
      <div className="bf-bottom">
        {date && <p className="bf-date">{date}</p>}
        <p className="bf-guest">{salutation}</p>
        <form action={token ? openInvitationAction : undefined} onSubmit={open} className="bf-open">
          {token && <input type="hidden" name="token" value={token} />}
          <button type="submit" disabled={phase === "opening" || step !== "done"}>{phase === "opening" ? copy.opening : copy.open}</button>
        </form>
        {error && <p role="alert" className="bf-error">{en ? "The invitation could not be opened. Try again." : "Undangan belum bisa dibuka. Silakan coba lagi."}</p>}
      </div>
      <div className="bf-whiteout" aria-hidden="true" />
    </div>
  );
}
