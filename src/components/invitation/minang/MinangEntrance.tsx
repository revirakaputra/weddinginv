"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { activateInvitationAction, openInvitationAction } from "@/app/u/actions";
import { guestT } from "@/lib/i18n/guest";
import type { Locale } from "@/lib/format";

export function MinangMotion({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = root.current;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    if (!element || motion.matches) return;
    const scenes = [...element.querySelectorAll(".mn-scene")];
    const content = [...element.querySelectorAll(".mn-person > p, .mn-person > h3, .mn-welcome p, .mn-info, .paper section")];
    const reveals = [...scenes, ...content];
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) entry.target.classList.toggle("mn-in-view", entry.isIntersecting);
    });
    element.querySelectorAll(".mn-scene, .mn-hero").forEach((scene) => observer.observe(scene));
    element.classList.add("mn-motion");
    let frame = 0;
    function update() {
      frame = 0;
      const positions = reveals.map((item) => item.getBoundingClientRect().top + (item.classList.contains("mn-scene") ? 58 : 0));
      reveals.forEach((item, index) => item.classList.toggle("mn-reveal", positions[index] < innerHeight - 45));
    }
    function schedule() { if (!frame) frame = requestAnimationFrame(update); }
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      cancelAnimationFrame(frame);
      observer.disconnect();
      element.classList.remove("mn-motion");
    };
  }, []);

  return <div ref={root}>{children}</div>;
}

export default function MinangEntrance({ couple, salutation, locale, token, children }: {
  couple: string; salutation: string; locale: Locale; token?: string; children?: ReactNode;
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
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const animation = new Promise<void>((resolve) => { timer.current = setTimeout(resolve, reduced ? 0 : 2800); });
    try {
      const [activation] = await Promise.all([token ? activateInvitationAction(token) : null, animation]);
      if (token) {
        if (activation?.ok) router.refresh();
        else { router.refresh(); throw new Error("Invitation unavailable"); }
      } else {
        setPhase("open");
      }
    } catch {
      setError(true);
      setPhase("closed");
      pending.current = false;
    }
  }

  return (
    <>
      {phase !== "open" && (
        <div className={`mn-cover ${phase === "opening" ? "mn-opening" : ""}`}>
          <div className="mn-cover-landscape" aria-hidden="true" />
          <div className="mn-door mn-door-left" aria-hidden="true" />
          <div className="mn-door mn-door-right" aria-hidden="true" />
          <div className="mn-cover-copy">
            <div>
              <p className="mn-kicker">{copy.kicker}</p>
              <h1 className="mn-names">{couple}</h1>
              <p>{salutation}</p>
              <form action={token ? openInvitationAction : undefined} onSubmit={open}>
                {token && <input type="hidden" name="token" value={token} />}
                <button type="submit" disabled={phase === "opening"}>{phase === "opening" ? copy.opening : copy.open}</button>
              </form>
              {error && <p role="alert">{locale === "en" ? "The invitation could not be opened. Try again." : "Undangan belum bisa dibuka. Silakan coba lagi."}</p>}
            </div>
          </div>
        </div>
      )}
      {phase === "open" && children}
    </>
  );
}
