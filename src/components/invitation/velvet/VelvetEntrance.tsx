"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { activateInvitationAction, openInvitationAction } from "@/app/u/actions";
import { guestT } from "@/lib/i18n/guest";
import type { Locale } from "@/lib/format";
import { prepareCanvas, prepareGpu } from "./cloth";

const DURATION = 2250;
const FABRIC = "/themes/tirai-beludru/curtain.webp";

export default function VelvetEntrance({
  locale, token, couple, salutation, pax, children,
}: { locale: Locale; token?: string; couple: string; salutation?: string; pax?: string; children?: ReactNode }) {
  const text = guestT(locale);
  const router = useRouter();
  const root = useRef<HTMLElement>(null);
  const gpu = useRef<HTMLCanvasElement>(null);
  const cpu = useRef<HTMLCanvasElement>(null);
  const coverButton = useRef<HTMLButtonElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const elapsed = useRef(0);
  const animation = useRef(0);
  const fallbackTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const busy = useRef(false);
  const mounted = useRef(false);
  const drawing = useRef<{ canvas: HTMLCanvasElement; draw: (ms: number) => void; scale: number } | null>(null);
  const [phase, setPhase] = useState<"closed" | "opening" | "waiting" | "revealed">("closed");
  const [renderer, setRenderer] = useState<"css" | "webgl" | "canvas">("css");
  const [failed, setFailed] = useState(false);

  function draw(ms: number) {
    drawing.current?.draw(ms);
  }

  const resize = useCallback(() => {
    const surface = drawing.current;
    const size = root.current?.getBoundingClientRect();
    if (!surface || !size?.width || !size.height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, surface.scale, 1150 / size.width);
    const width = Math.round(size.width * ratio);
    const height = Math.round(size.height * ratio);
    if (surface.canvas.width !== width) surface.canvas.width = width;
    if (surface.canvas.height !== height) surface.canvas.height = height;
    if (busy.current) surface.draw(elapsed.current);
  }, []);

  useEffect(() => {
    mounted.current = true;
    const fabric = new Image();
    function prepare() {
      if (busy.current || !mounted.current || !gpu.current || !cpu.current) return;
      const accelerated = prepareGpu(gpu.current, fabric);
      if (accelerated) {
        drawing.current = { canvas: gpu.current, draw: accelerated, scale: 1.35 };
        setRenderer("webgl");
      } else {
        const fallback = prepareCanvas(cpu.current, fabric);
        if (fallback) {
          drawing.current = { canvas: cpu.current, draw: fallback, scale: 1 };
          setRenderer("canvas");
        }
      }
      resize();
    }
    fabric.addEventListener("load", prepare);
    fabric.src = FABRIC;
    const observer = new ResizeObserver(resize);
    if (root.current) observer.observe(root.current);

    return () => {
      mounted.current = false;
      fabric.removeEventListener("load", prepare);
      observer.disconnect();
      cancelAnimationFrame(animation.current);
      if (fallbackTimer.current !== null) clearTimeout(fallbackTimer.current);
      drawing.current = null;
    };
  }, [resize]);

  useEffect(() => {
    if (phase === "revealed") content.current?.focus({ preventScroll: true });
    if (failed) coverButton.current?.focus({ preventScroll: true });
  }, [phase, failed]);

  function animate(reduced: boolean) {
    if (reduced) {
      elapsed.current = DURATION;
      resize();
      return Promise.resolve();
    }
    return new Promise<void>((resolve) => {
      if (!drawing.current) {
        fallbackTimer.current = setTimeout(resolve, DURATION);
        return;
      }
      let start: number | undefined;
      function step(now: number) {
        start ??= now;
        elapsed.current = Math.min(DURATION, now - start);
        draw(elapsed.current);
        if (elapsed.current < DURATION) animation.current = requestAnimationFrame(step);
        else resolve();
      }
      resize();
      animation.current = requestAnimationFrame(step);
    });
  }

  async function open(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current) return;
    busy.current = true;
    elapsed.current = 0;
    setFailed(false);
    setPhase("opening");
    await animate(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    if (!mounted.current) return;
    if (!token) {
      setPhase("revealed");
      return;
    }

    setPhase("waiting");
    const result = await activateInvitationAction(token).catch(() => null);
    if (!mounted.current) return;
    if (result === null) {
      busy.current = false;
      setFailed(true);
      setPhase("closed");
    } else {
      // A denied activation also refreshes so the server can show the locked, expired or invalid state.
      router.refresh();
    }
  }

  const active = phase === "opening" || phase === "waiting";
  return (
    <>
      <section ref={root} className={`velvet-intro${children ? " velvet-preview-intro" : ""}`} data-phase={phase} data-renderer={renderer}
        hidden={phase === "revealed"} aria-label={text.kicker} lang={locale}>
        <div className="velvet-intro-hall" aria-hidden="true" />
        <div className="velvet-intro-fallback" aria-hidden="true" />
        <canvas ref={gpu} className="velvet-cloth" aria-hidden="true" hidden={!active || renderer !== "webgl"} />
        <canvas ref={cpu} className="velvet-cloth" aria-hidden="true" hidden={!active || renderer !== "canvas"} />
        <div className="velvet-cover-copy">
          <p className="velvet-kicker">{text.kicker}</p>
          <h1 className="velvet-names">{couple}</h1>
          {salutation && <p className="velvet-cover-guest">{text.dear}<strong>{salutation}</strong>{pax}</p>}
          <form action={token ? openInvitationAction : undefined} onSubmit={open}>
            {token && <input type="hidden" name="token" value={token} />}
            <button ref={coverButton} type="submit" className="velvet-open-button" disabled={active}>{active ? text.opening : text.open}</button>
          </form>
          {failed && <p role="alert">{locale === "id" ? "Undangan belum bisa dibuka. Coba lagi." : "The invitation could not open. Try again."}</p>}
          {token && <p className="velvet-cover-note">{text.coverNote}</p>}
        </div>
        {phase === "waiting" && <p className="velvet-waiting" role="status">{text.opening}</p>}
      </section>
      {children && (
        <>
          <div ref={content} className="velvet-preview-content" tabIndex={-1} hidden={phase !== "revealed"}>{children}</div>
          <noscript><style>{".velvet-preview-intro{display:none!important}.velvet-preview-content[hidden]{display:block!important}"}</style></noscript>
        </>
      )}
    </>
  );
}
