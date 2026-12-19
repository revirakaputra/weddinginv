"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { activateInvitationAction, openInvitationAction } from "@/app/u/actions";
import { guestT } from "@/lib/i18n/guest";
import type { Locale } from "@/lib/format";
import Stage3D, { type Stage3DHandle } from "./Stage3D";

export const MEDIA = "/themes/panggung-cat-air";

// Menyalakan animasi hanya setelah JavaScript jalan; tanpa JS semua isi tetap terlihat.
// Setiap bagian [data-pg] mendapat kelas pg-in sekali saat pertama terlihat, jadi animasinya tidak berulang.
export function PanggungMotion({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    el.classList.add("pg-on");
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("pg-in");
        observer.unobserve(entry.target);
      }
    }, { threshold: 0.28 });
    el.querySelectorAll("[data-pg]").forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, []);
  return <div ref={root}>{children}</div>;
}

// Huruf muncul satu per satu dalam urutan acak yang selalu sama.
export function Letters({ text }: { text: string }) {
  const chars = [...text];
  const order = chars.map((_, i) => ((i * 7919) % 97) / 97);
  return (
    <span className="pg-letters" aria-label={text}>
      {chars.map((c, i) => (
        <span key={i} aria-hidden="true" style={{ ["--d" as string]: `${(order[i] * 1.6).toFixed(2)}s` }}>{c === " " ? "\u00a0" : c}</span>
      ))}
    </span>
  );
}

export function Scene() {
  return (
    <div className="pg-scene" aria-hidden="true">
      <img className="pg-arch" src={`${MEDIA}/gapura.webp`} alt="" />
      <img className="pg-shrub pg-shrub-l" src={`${MEDIA}/cemara.webp`} alt="" />
      <img className="pg-shrub pg-shrub-r" src={`${MEDIA}/cemara.webp`} alt="" />
    </div>
  );
}

// Tirai kiri dan kanan. Di sampul keduanya menutup; setelah dibuka keduanya tetap terlihat di tepi sebagai bingkai panggung.
export function Sides() {
  return (
    <>
      <div className="pg-side pg-side-l" aria-hidden="true" />
      <div className="pg-side pg-side-r" aria-hidden="true" />
    </>
  );
}

export function Valance() {
  return <img className="pg-valance" src={`${MEDIA}/lambrekin.webp`} alt="" aria-hidden="true" />;
}

const OPEN_MS = 2500;

export default function PanggungEntrance({ couple, salutation, locale, token, children }: {
  couple: readonly [string, string]; salutation: string; locale: Locale; token?: string; children?: ReactNode;
}) {
  const copy = guestT(locale);
  const router = useRouter();
  const [phase, setPhase] = useState<"closed" | "opening" | "open">("closed");
  const [error, setError] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pending = useRef(false);
  const three = useRef<Stage3DHandle>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  async function open(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    pending.current = true;
    setPhase("opening");
    setError(false);
    const curtain = three.current?.ready()
      ? three.current.open()
      : new Promise<void>((resolve) => { timer.current = setTimeout(resolve, OPEN_MS); });
    try {
      const [activation] = await Promise.all([token ? activateInvitationAction(token) : null, curtain]);
      if (token) {
        router.refresh();
        if (!activation?.ok) throw new Error("Invitation unavailable");
      } else {
        setPhase("open");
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
    <div className={`pg-cover ${phase === "opening" ? "pg-opening" : ""}`}>
      <Scene />
      <Stage3D ref={three} start="closed" />
      <div className="pg-curtain" aria-hidden="true" />
      <Sides />
      <Valance />
      <div className="pg-cover-card">
        <p className="pg-kicker">{copy.kicker}</p>
        <h1 className="pg-cover-names">
          <span>{a}</span>
          {b && <span className="pg-amp">&amp;</span>}
          {b && <span>{b}</span>}
        </h1>
        <p className="pg-cover-guest">{salutation}</p>
        <form action={token ? openInvitationAction : undefined} onSubmit={open}>
          {token && <input type="hidden" name="token" value={token} />}
          <button type="submit" disabled={phase === "opening"}>{phase === "opening" ? copy.opening : copy.open}</button>
        </form>
        {error && <p role="alert">{locale === "en" ? "The invitation could not be opened. Try again." : "Undangan belum bisa dibuka. Silakan coba lagi."}</p>}
      </div>
    </div>
  );
}
