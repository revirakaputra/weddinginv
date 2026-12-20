"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { activateInvitationAction, openInvitationAction } from "@/app/u/actions";
import { guestT } from "@/lib/i18n/guest";
import type { Locale } from "@/lib/format";
import { Booth, Strip } from "./BilikParts";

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

export default function BilikEntrance({ couple, salutation, locale, date, stripDate, token, children }: {
  couple: readonly [string, string]; salutation: string; locale: Locale; date: string | null; stripDate: string | null; token?: string; children?: ReactNode;
}) {
  const copy = guestT(locale);
  const router = useRouter();
  const [phase, setPhase] = useState<"closed" | "opening" | "open">("closed");
  const [error, setError] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pending = useRef(false);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  async function open(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    pending.current = true;
    setPhase("opening");
    setError(false);
    const wait = new Promise<void>((resolve) => { timer.current = setTimeout(resolve, OPEN_MS); });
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
    <div className={`bf-cover bf-on ${phase === "opening" ? "bf-opening" : ""}`} data-preview={token ? undefined : ""}>
      <div className="bf-top">
        <p className="bf-kicker">{copy.kicker}</p>
        <h1 className="bf-names">
          <span>{a}</span>
          {b && <span className="bf-amp">&amp;</span>}
          {b && <span>{b}</span>}
        </h1>
      </div>
      <Booth flash>
        <Strip state="blank" a={a} b={b} date={stripDate} className="bf-printing" />
      </Booth>
      <div className="bf-bottom">
        {date && <p className="bf-date">{date}</p>}
        <p className="bf-guest">{salutation}</p>
        <form action={token ? openInvitationAction : undefined} onSubmit={open} className="bf-open">
          {token && <input type="hidden" name="token" value={token} />}
          <button type="submit" disabled={phase === "opening"}>{phase === "opening" ? copy.opening : copy.open}</button>
        </form>
        {error && <p role="alert" className="bf-error">{locale === "en" ? "The invitation could not be opened. Try again." : "Undangan belum bisa dibuka. Silakan coba lagi."}</p>}
      </div>
      <div className="bf-whiteout" aria-hidden="true" />
    </div>
  );
}
