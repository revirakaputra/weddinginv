"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { activateInvitationAction, openInvitationAction } from "@/app/u/actions";
import { guestT } from "@/lib/i18n/guest";
import type { Locale } from "@/lib/format";
import { Confetti, HEART, Machine, type ReelSpin } from "./SlotParts";
import Slot3DView, { type Slot3DHandle } from "./Slot3DView";

const OPEN_MS = 1000;
const SPIN_MS = 2900;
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
  let gap = 0.12;
  while (at < t + 2.45) { tone(ctx, at, 1800 + Math.round(at * 10) % 2 * 300, 0.02, 0.05, "square"); at += gap; gap = at < t + 0.9 ? Math.max(0.05, gap - 0.01) : gap + 0.006; }
  // denting tiap gulungan berhenti, kiri ke kanan
  [1.57, 2.02, 2.47].forEach((d, i) => tone(ctx, t + d, 1320 + i * 220, 0.35, 0.18));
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
    if (token && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) setStep("done");
  }, [token]);

  const [a, b] = couple;
  const dr = dateReels(eventDate, locale);
  const ini: [string, string, string] = [initial(a), "&", initial(b) || "♡"];
  const round = step === "spin1" || step === "date" ? 1 : step === "spin2" || step === "done" ? 2 : 0;
  // Isi yang lewat saat gulungan berputar: hati dan nilai acak yang masuk akal (tanggal / huruf).
  const fillValue = (r: number, i: number, k: number) => k % 3 === 2 ? HEART : r === 1
    ? [String(1 + ((k * 7 + i * 3) % 28)).padStart(2, "0"), MONTHS[(k * 5 + i) % 12], String(2024 + ((k * 3 + i) % 7))][i]
    : [LETTERS[(k * 7 + i) % LETTERS.length], "&", LETTERS[(k * 11 + i * 5) % LETTERS.length]][i];
  const fill = (i: number) => Array.from({ length: 7 + i * 3 }, (_, k) => fillValue(round, i, k));
  const reels = [0, 1, 2].map((i): ReelSpin => round === 0
    ? { value: HEART, spin: 0 }
    : round === 1 ? { value: dr[i], from: HEART, fill: fill(i), spin: 1 } : { value: ini[i], from: dr[i], fill: fill(i), spin: 2 }) as [ReelSpin, ReelSpin, ReelSpin];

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

  const three = useRef<Slot3DHandle>(null);
  function pull() {
    if (step !== "idle" && step !== "date") return;
    const next = step === "idle" ? 1 : 2;
    setStep(next === 1 ? "spin1" : "spin2");
    sound(playPull);
    if (three.current?.ready()) {
      three.current.pull();
      three.current.spin(next === 1 ? dr : ini, (i, k) => fillValue(next, i, k));
    }
    timers.current.push(setTimeout(() => {
      if (next === 1) setStep("date");
      else { setStep("done"); sound(playWin); three.current?.win(); }
    }, SPIN_MS));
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
    <div className={`bf-cover bf-on tc-cover ${step === "done" ? "tc-win" : ""} ${phase === "opening" ? "bf-opening" : ""}`} data-step={step} data-preview={token ? undefined : ""}>
      <noscript><style>{".tc-cover .bf-bottom{opacity:1!important;visibility:visible!important}.bf-tap,.bf-mute,.tc-lever-hit{display:none!important}"}</style></noscript>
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
      <Machine reels={reels} pulling={step === "spin1" || step === "spin2"}
        lever={<button type="button" className="tc-lever-hit" onClick={pull} disabled={!canPull} aria-label={prompt ?? (en ? "Lever" : "Tuas")} />}>
        <Slot3DView ref={three} values={[HEART, HEART, HEART]} onLever={pull} />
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
