"use client";

import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { activateInvitationAction, openInvitationAction } from "@/app/u/actions";
import type { Locale } from "@/lib/format";
import { guestT } from "@/lib/i18n/guest";

export default function SakuraStage({ couple, guest, locale, token, live, children }: {
  couple: string; guest: string; locale: Locale; token?: string; live?: boolean; children?: ReactNode;
}) {
  const [phase, setPhase] = useState(live ? "open" : "closed");
  const [error, setError] = useState(false);
  const scene = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const router = useRouter();
  const t = guestT(locale);

  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (phase === "open" && !live) title.current?.focus({ preventScroll: true });
  }, [phase, live]);

  async function open(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (phase !== "closed") return;
    setPhase("opening");
    setError(false);

    const duration = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1600;
    const animation = new Promise<void>((resolve) => { timer.current = setTimeout(resolve, duration); });
    try {
      const [activation] = await Promise.all([token ? activateInvitationAction(token) : null, animation]);
      if (token) {
        if (!activation?.ok) {
          setError(true);
          setPhase("closed");
        }
        router.refresh();
      } else {
        setPhase("open");
      }
    } catch {
      setError(true);
      setPhase("closed");
    }
  }

  return (
    <div className="sakura" lang={locale}>
      <section className="sakura-hero" data-phase={phase}
        onPointerMove={(event) => {
          if (event.pointerType !== "mouse" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
          const box = event.currentTarget.getBoundingClientRect();
          scene.current?.style.setProperty("--mx", String((event.clientX - box.left) / box.width - .5));
          scene.current?.style.setProperty("--my", String((event.clientY - box.top) / box.height - .5));
        }}
        onPointerLeave={() => {
          scene.current?.style.removeProperty("--mx");
          scene.current?.style.removeProperty("--my");
        }}>
        <div className="sakura-camera" aria-hidden="true">
          <div className="sakura-scene" ref={scene}>
            <div className="sakura-layer sakura-sky" />
            <div className="sakura-layer sakura-landscape" />
            <div className="sakura-layer sakura-clouds" />
            <div className="sakura-layer sakura-ripples" />
            <div className="sakura-layer sakura-mist" />
            <div className="sakura-layer sakura-petals sakura-petals-far"><Petals count={8} offset={0} /></div>
            <div className="sakura-layer sakura-petals sakura-leaves"><Petals count={6} offset={12} /></div>
            <div className="sakura-layer sakura-petals sakura-petals-near"><Petals count={5} offset={7} /></div>
          </div>
        </div>
        <div className="sakura-hero-copy" aria-hidden={phase !== "open"}>
          <p>{t.kicker}</p>
          <h1 ref={title} tabIndex={-1}>{couple}</h1>
        </div>
        {phase !== "open" && (
          <div className="sakura-entrance">
            <div className="sakura-panel sakura-panel-left" aria-hidden="true" />
            <div className="sakura-panel sakura-panel-right" aria-hidden="true" />
            <div className="sakura-cover">
              <p>{t.kicker}</p>
              <h2>{couple}</h2>
              <span>{t.dear} {guest}</span>
              <form action={token ? openInvitationAction : undefined} onSubmit={open}>
                {token && <input type="hidden" name="token" value={token} />}
                <button type="submit" disabled={phase === "opening"}>{phase === "opening" ? t.opening : t.open}</button>
              </form>
              {error && <p role="alert">{locale === "id" ? "Silakan coba buka kembali." : "Please try opening the invitation again."}</p>}
            </div>
          </div>
        )}
      </section>
      {phase === "open" && children && <div className="sakura-details">
        <div className="sakura-petals sakura-leaves sakura-detail-leaves" aria-hidden="true"><Petals count={5} offset={3} /></div>
        {children}
      </div>}
    </div>
  );
}

function Petals({ count, offset }: { count: number; offset: number }) {
  return Array.from({ length: count }, (_, index) => {
    const seed = index + offset;
    return <i key={index} style={{
      "--x": `${(seed * 37 + 5) % 100}%`,
      "--time": `${9 + (seed * 13) % 8}s`,
      "--delay": `-${(seed * 7) % 17}s`,
      "--size": `${8 + (seed * 3) % 8}px`,
    } as CSSProperties} />;
  });
}
