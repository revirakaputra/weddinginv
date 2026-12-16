"use client";

import { useId, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { activateInvitationAction, openInvitationAction } from "@/app/u/actions";
import { guestT } from "@/lib/i18n/guest";
import type { Locale } from "@/lib/format";

const MEDIA = "/themes/taman-pegunungan/";
const INTRO_MS = 4850;
const trees = ["left-mid", "right-mid", "left-near", "right-near"];
const trunks = ["pohon-kiri-tengah", "pohon-kanan-tengah", "pohon-kiri-dekat", "pohon-kanan-dekat"];
const petals = [
  { left: "14%", size: "10px", speed: "13s", delay: "-3s" },
  { left: "29%", size: "7px", speed: "15s", delay: "-8s" },
  { left: "53%", size: "8px", speed: "16s", delay: "-14s" },
  { left: "70%", size: "11px", speed: "12s", delay: "-5s" },
  { left: "85%", size: "9px", speed: "14s", delay: "-10s" },
];

function MountainArt({ playing }: { playing: boolean }) {
  const background = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = background.current;
    if (!video) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    function sync() {
      if (!video) return;
      if (playing && !document.hidden && !motion.matches) void video.play().catch(() => {});
      else video.pause();
    }
    sync();
    motion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      motion.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
      video.pause();
    };
  }, [playing]);

  return (
    <div className="mountain-art" aria-hidden="true">
      <div className="mountain-landscape">
        <video ref={background} className="mountain-valley" src={MEDIA + "lembah-air-mancur.mp4"}
          poster={MEDIA + "lembah-air-mancur.webp"} preload="none" muted loop playsInline />
      </div>
      <div className="mountain-veil" />
      <div className="mountain-birds"><i><b /><b /></i><i><b /><b /></i><i><b /><b /></i><i><b /><b /></i></div>
      <img className="mountain-canopy-depth" src={MEDIA + "pepohonan.webp"} alt="" />
      {trees.map((tree, index) => (
        <div key={tree} className={`mountain-forest-tree mountain-forest-tree-${tree}`}>
          <div className="mountain-tree-cutout">
            <img className="mountain-forest-trunk" src={MEDIA + trunks[index] + ".webp"} alt="" />
            <img className="mountain-forest-crown" src={MEDIA + trunks[index] + ".webp"} alt="" />
          </div>
        </div>
      ))}
      <div className="mountain-plant mountain-plant-tree">
        <div className="mountain-tree-cutout">
          <img className="mountain-tree-trunk" src={MEDIA + "pohon-berbunga.webp"} alt="" />
          <img className="mountain-tree-crown" src={MEDIA + "pohon-berbunga.webp"} alt="" />
        </div>
      </div>
      <div className="mountain-plant mountain-plant-ferns"><img src={MEDIA + "pakis-anggrek.webp"} alt="" /></div>
      <div className="mountain-plant mountain-plant-low"><img src={MEDIA + "pakis-anggrek.webp"} alt="" /></div>
      <img className="mountain-flower-bed mountain-flowers-top" src={MEDIA + "bunga.webp"} alt="" />
      <img className="mountain-flower-bed mountain-flowers-low" src={MEDIA + "bunga.webp"} alt="" />
      <div className="mountain-plant mountain-plant-jasmine"><img src={MEDIA + "melati-gantung.webp"} alt="" /></div>
      <div className="mountain-petals">
        {petals.map(({ left, size, speed, delay }) => (
          <i key={left} style={{ left, width: size, height: `calc(${size} * .72)`, animationDuration: speed, animationDelay: delay }} />
        ))}
      </div>
      <img className="mountain-leaves mountain-leaves-upper" src={MEDIA + "pepohonan.webp"} alt="" />
      <img className="mountain-leaves mountain-cross-left" src={MEDIA + "pepohonan.webp"} alt="" />
      <img className="mountain-leaves mountain-cross-right" src={MEDIA + "pepohonan.webp"} alt="" />
      <div className="mountain-branch-bank">
        <img src={MEDIA + "ranting-bawah.webp"} alt="" />
      </div>
      <div className="mountain-leaf-shadow" />
    </div>
  );
}

type Props = {
  mode: "cover" | "preview" | "live";
  locale: Locale;
  names: readonly [string, string];
  date?: string;
  guest?: string;
  token?: string;
  children?: ReactNode;
};

export default function MountainStage({ mode, locale, names, date, guest, token, children }: Props) {
  const text = guestT(locale);
  const router = useRouter();
  const detailsId = useId();
  const stage = useRef<HTMLElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const openButton = useRef<HTMLButtonElement>(null);
  const skipButton = useRef<HTMLButtonElement>(null);
  const completeIntro = useRef<(() => void) | null>(null);
  const mounted = useRef(false);
  const [visible, setVisible] = useState(false);
  const [phase, setPhase] = useState<"closed" | "opening" | "waiting" | "ready">(mode === "live" ? "ready" : "closed");
  const [failed, setFailed] = useState(false);
  const isClosed = phase === "closed";
  const isReady = phase === "ready";
  const couple = names.filter(Boolean).join(" & ");

  useEffect(() => {
    mounted.current = true;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    if (stage.current) observer.observe(stage.current);
    return () => {
      mounted.current = false;
      observer.disconnect();
      completeIntro.current?.();
    };
  }, []);

  useEffect(() => {
    if (phase === "opening") skipButton.current?.focus({ preventScroll: true });
    if (phase === "ready" && mode !== "live") heading.current?.focus({ preventScroll: true });
    if (failed) openButton.current?.focus({ preventScroll: true });
  }, [failed, mode, phase]);

  function finishPlayback() {
    completeIntro.current?.();
  }

  async function open(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isClosed || completeIntro.current) return;
    setFailed(false);
    setPhase("opening");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const animation = new Promise<void>((resolve) => {
      const timer = window.setTimeout(finish, reduced ? 0 : INTRO_MS);
      function finish() {
        window.clearTimeout(timer);
        completeIntro.current = null;
        if (mounted.current && mode === "cover") setPhase("waiting");
        resolve();
      }
      completeIntro.current = finish;
    });
    try {
      if (token) {
        const [activation] = await Promise.all([activateInvitationAction(token), animation]);
        if (!mounted.current) return;
        if (!activation.ok) setPhase("closed");
        router.refresh();
      } else {
        await animation;
        if (mounted.current) setPhase("ready");
      }
    } catch {
      finishPlayback();
      if (mounted.current) {
        setPhase("closed");
        setFailed(true);
      }
    }
  }

  function skip() {
    for (const animation of stage.current?.getAnimations({ subtree: true }) ?? []) {
      if (animation.effect?.getTiming().iterations !== Infinity) animation.finish();
    }
    finishPlayback();
  }

  return (
    <div className="theme-mountain" lang={locale}>
      <div className="mountain-wrap">
        <section ref={stage} aria-label={text.title(couple)} className={[
          "mountain-stage", !isClosed && "mountain-revealed", mode === "live" && "mountain-static",
          visible && "mountain-in-view",
        ].filter(Boolean).join(" ")}>
          <MountainArt playing={!isClosed && visible} />
            <div className="mountain-title" aria-hidden={isClosed}>
              <p className="mountain-small-caps">{text.kicker}</p>
              <h1 ref={heading} tabIndex={-1} aria-label={couple}>
                <span>{names[0]}</span>
                {names[1] && <><span className="mountain-ampersand" aria-hidden="true">&amp;</span><span>{names[1]}</span></>}
              </h1>
              {date && <p className="mountain-cover-date">{date}</p>}
            </div>
          {isClosed && (
            <form className="mountain-start" action={token ? openInvitationAction : undefined} onSubmit={open}>
              {token && <input type="hidden" name="token" value={token} />}
              <p className="mountain-small-caps">{text.kicker}</p>
              <h1>{couple}</h1>
              {date && <p className="mountain-opening-date">{date}</p>}
              {guest && <div className="mountain-recipient"><span className="mountain-small-caps">{text.dear}</span><p>{guest}</p></div>}
              <button type="submit" className="mountain-pill" ref={openButton}>{text.open} <span aria-hidden="true">↗</span></button>
              {token && <p className="mountain-cover-note">{text.coverNote}</p>}
              {failed && <p className="mountain-cover-note" role="alert">{locale === "id" ? "Undangan belum terbuka. Silakan coba lagi." : "The invitation could not be opened. Try again."}</p>}
              <span className="mountain-cover-branch mountain-cover-branch-left" aria-hidden="true" />
              <span className="mountain-cover-branch mountain-cover-branch-right" aria-hidden="true" />
            </form>
          )}
          {phase === "opening" && <button className="mountain-control" type="button" onClick={skip} ref={skipButton}>{locale === "id" ? "Lewati intro" : "Skip intro"}</button>}
          {phase === "waiting" && <p className="mountain-pill mountain-details-link" role="status">{text.opening}</p>}
          {isReady && mode === "preview" && (
            <button className="mountain-control" type="button" onClick={() => setPhase("closed")}>
              {locale === "id" ? "Ulangi intro" : "Replay intro"}
            </button>
          )}
          {isReady && children && (
            <a className="mountain-pill mountain-details-link" href={`#${detailsId}`}>
              {locale === "id" ? "Lihat detail" : "View details"} <span aria-hidden="true">↓</span>
            </a>
          )}
        </section>
        {children && <div id={detailsId} className="mountain-content" hidden={!isReady}>{children}</div>}
      </div>
    </div>
  );
}
