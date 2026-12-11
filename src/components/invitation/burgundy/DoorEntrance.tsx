"use client";

// DoorEntrance: layar pembuka pintu kayu 3D.
// - mode "cover": halaman sampul (link belum aktif di browser ini). Tombol tetap form POST ke
//   openInvitationAction bila JavaScript mati; dengan JavaScript, pintu dibuka sambil link diaktifkan,
//   lalu halaman dimuat ulang dan kamera melanjutkan masuk tanpa menutup pintu lagi.
// - mode "open"/"preview": undangan sudah boleh tampil; tombol hanya memainkan intro.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { activateInvitationAction, openInvitationAction } from "@/app/u/actions";
import { BURGUNDY, REVEAL_EVENT, continueKey, reducedMotion, type EntranceConfig } from "./config";
import { cameraThrough, openDoors, revealPage, setOpened, type SceneEls } from "./cinematic";
import "@fontsource/great-vibes/400.css";
import "@fontsource/montserrat/400.css";
import "@fontsource/montserrat/600.css";
import "./burgundy.css";
import { BotanicalLayer, GoldenParticles, useMouseParallax } from "./layers";

if (typeof window !== "undefined") gsap.registerPlugin(ScrollTrigger);
const useIsoLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;

type Props = {
  mode: "cover" | "open" | "preview";
  continueId: string;
  token?: string;
  contentId?: string;
  kicker: string;
  names: [string, string];
  dear: string;
  salutation: string;
  pax: string;
  openLabel: string;
  openingLabel: string;
  skipLabel: string;
  dialogLabel: string;
  note?: string;
  cfg?: EntranceConfig;
};

export default function DoorEntrance(p: Props) {
  const cfg = p.cfg ?? BURGUNDY;
  const router = useRouter();
  const root = useRef<HTMLDivElement>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [playing, setPlaying] = useState(false);
  useMouseParallax(root, 14);

  function els(): SceneEls | null {
    const r = root.current;
    if (!r) return null;
    const q = <T extends HTMLElement>(s: string) => r.querySelector<T>(s)!;
    return {
      root: r,
      bg: q(".bd-entrance-bg"),
      scene: q(".bd-scene"),
      doorL: q("[data-door=left]"),
      doorR: q("[data-door=right]"),
      shadeL: q("[data-door=left] .bd-door-shade"),
      shadeR: q("[data-door=right] .bd-door-shade"),
      seam: q(".bd-seam"),
      hole: q(".bd-hole"),
      intro: Array.from(r.querySelectorAll<HTMLElement>("[data-intro]")),
      flowers: {
        left: r.querySelector("[data-flower=left]"),
        right: r.querySelector("[data-flower=right]"),
        tl: r.querySelector("[data-flower=tl]"),
        tr: r.querySelector("[data-flower=tr]"),
      },
    };
  }

  function finish() {
    try {
      sessionStorage.removeItem(continueKey(p.continueId));
    } catch {}
    window.dispatchEvent(new Event(REVEAL_EVENT));
    setDone(true);
  }

  // Kunci scroll & sembunyikan isi dari pembaca layar selama intro tampil.
  useEffect(() => {
    if (done) return;
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    const content = p.contentId ? document.getElementById(p.contentId) : null;
    if (content) content.inert = true;
    return () => {
      html.style.overflow = prev;
      if (content) content.inert = false;
      ScrollTrigger.refresh();
    };
  }, [done, p.contentId]);

  // Baru membuka pintu di halaman sampul: mulai dari pintu terbuka, langsung kamera masuk.
  useIsoLayout(() => {
    if (p.mode === "cover") return;
    // Penanda dihapus di finish(), bukan di sini: efek bisa berjalan dua kali (StrictMode) sebelum animasi selesai.
    let flag = false;
    try {
      const at = Number(sessionStorage.getItem(continueKey(p.continueId)));
      flag = at > 0 && Date.now() - at < 60_000;
    } catch {}
    if (!flag) return;
    const e = els();
    if (!e) return;
    setOpened(e, cfg);
    setPlaying(true);
    if (reducedMotion()) {
      finish();
      return;
    }
    const tl = gsap.timeline({ onComplete: finish });
    const T = cfg.timing;
    cameraThrough(tl, e, cfg, 0.15);
    tl.call(() => window.dispatchEvent(new Event(REVEAL_EVENT + ":start")), [], 0.15 + T.reveal - T.camera);
    revealPage(tl, e, cfg, 0.15 + T.reveal - T.camera);
    tlRef.current = tl;
    return () => {
      tl.kill();
    };
  }, []);

  useEffect(() => () => { tlRef.current?.kill(); }, []);

  function play(e: SceneEls, whole: boolean, onDoorsOpen?: () => void) {
    const T = cfg.timing;
    const tl = gsap.timeline({ onComplete: whole ? finish : undefined });
    openDoors(tl, e, cfg, 0);
    if (whole) {
      cameraThrough(tl, e, cfg, T.camera);
      tl.call(() => window.dispatchEvent(new Event(REVEAL_EVENT + ":start")), [], T.reveal);
      revealPage(tl, e, cfg, T.reveal);
    } else if (onDoorsOpen) {
      tl.call(onDoorsOpen, [], T.doorsEnd);
    }
    tlRef.current = tl;
  }

  async function onOpen(ev?: React.FormEvent) {
    ev?.preventDefault();
    if (busy || playing) return;
    const e = els();
    if (!e) return finish();
    setPlaying(true);

    if (p.mode !== "cover") {
      if (reducedMotion()) {
        gsap.to(e.root, { autoAlpha: 0, duration: 0.3, onComplete: finish });
        return;
      }
      play(e, true);
      return;
    }

    // Halaman sampul: aktifkan link sambil pintu terbuka.
    setBusy(true);
    const doorsOpened = reducedMotion()
      ? Promise.resolve()
      : new Promise<void>((resolve) => play(e, false, resolve));
    let ok = false;
    try {
      ok = (await activateInvitationAction(p.token ?? "")).ok;
    } catch {}
    await doorsOpened;
    if (ok) {
      try {
        sessionStorage.setItem(continueKey(p.continueId), String(Date.now()));
      } catch {}
    }
    router.refresh();
  }

  function skip() {
    const tl = tlRef.current;
    if (tl && p.mode !== "cover") {
      tl.progress(1);
      return;
    }
    if (p.mode !== "cover") finish();
  }

  if (done) return null;

  const [a, b] = p.names;
  const [hx0, hy0, hx1, hy1] = cfg.hole;
  const doorShade = (src: string): React.CSSProperties => ({ WebkitMaskImage: `url(${src})`, maskImage: `url(${src})` });

  const button = (
    <button type="submit" className="bd-open-btn" disabled={busy || playing} data-intro autoFocus>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
        <path d="M3 7l9 6 9-6" /><rect x="3" y="5" width="18" height="14" rx="2" />
      </svg>
      {busy ? p.openingLabel : p.openLabel}
    </button>
  );

  return (
    <div ref={root} className="bd-entrance" role="dialog" aria-modal="true" aria-label={p.dialogLabel}>
      <div className="bd-entrance-bg" data-depth="0.3" aria-hidden>
        <img src={cfg.assets.backdrop} alt="" fetchPriority="high" />
      </div>
      <div className="bd-entrance-light" aria-hidden />
      <GoldenParticles cfg={cfg} />

      <div className="bd-stage">
        <div className="relative z-[4] max-w-[92vw] text-center" data-intro>
          <p className="bd-kicker">{p.kicker}</p>
          <p className="bd-script mt-1 text-[clamp(1.9rem,8.5vw,3.6rem)] leading-[1.1] text-[#f5e6d3] drop-shadow-[0_2px_10px_rgba(0,0,0,0.7)] break-words">
            <span className="block">{a}</span>
            {b && <span className="block"><span className="mr-2 text-[0.65em] text-[#c49a58]">&amp;</span>{b}</span>}
          </p>
        </div>

        <div className="bd-scene z-[2]" data-depth="0.6">
          {/* Lapisan 3: isi di balik pintu (cahaya hangat & latar) */}
          <div className="bd-hole" style={{ left: `${hx0}%`, top: `${hy0}%`, width: `${hx1 - hx0}%`, height: `${hy1 - hy0}%` }} aria-hidden>
            <img src={cfg.assets.backdrop} alt="" />
          </div>
          {/* Lapisan 4: daun pintu, berputar pada engsel masing-masing */}
          <div className="bd-door" data-door="left" style={{ transformOrigin: `${cfg.hingeLeft}% 50%` }} aria-hidden>
            <img src={cfg.assets.doorLeft} alt="" />
            <div className="bd-door-shade" style={doorShade(cfg.assets.doorLeft)} />
            <div className="bd-door-edge" style={{ left: `${cfg.seam}%`, top: `${hy0}%`, transformOrigin: "0% 50%", transform: "rotateY(90deg)" }} />
          </div>
          <div className="bd-door" data-door="right" style={{ transformOrigin: `${cfg.hingeRight}% 50%` }} aria-hidden>
            <img src={cfg.assets.doorRight} alt="" />
            <div className="bd-door-shade" style={doorShade(cfg.assets.doorRight)} />
            <div className="bd-door-edge" style={{ right: `${100 - cfg.seam}%`, top: `${hy0}%`, transformOrigin: "100% 50%", transform: "rotateY(-90deg)" }} />
          </div>
          <div className="bd-seam" style={{ left: `${cfg.seam}%`, top: `${hy0 + 4}%`, height: `${hy1 - hy0 - 6}%` }} aria-hidden />
          {/* Lapisan 5: bingkai diam */}
          <img src={cfg.assets.frame} alt="" aria-hidden className="drop-shadow-[0_24px_40px_rgba(0,0,0,0.55)]" />
        </div>

        <div className="relative z-[4] flex w-full max-w-sm flex-col items-center gap-3 text-center" data-intro>
          <div>
            <p className="text-[0.7rem] uppercase tracking-[0.3em] text-[#d6b177]">{p.dear}</p>
            <p className="bd-serif mt-1 text-2xl font-semibold leading-tight text-[#f5e6d3] break-words sm:text-3xl">{p.salutation}</p>
            <p className="text-xs text-[#dcc3b3]">{p.pax}</p>
          </div>
        </div>
        {p.mode === "cover" ? (
          <form action={openInvitationAction} onSubmit={onOpen} className="relative z-[4]">
            <input type="hidden" name="token" value={p.token} />
            {button}
          </form>
        ) : (
          <form onSubmit={onOpen} className="relative z-[4]">{button}</form>
        )}
        {p.note && (
          <p data-intro className="relative z-[4] mx-auto max-w-xs rounded-lg bg-[#1a070b]/55 px-3 py-1.5 text-center text-[0.68rem] leading-relaxed text-[#cdb3a3]">{p.note}</p>
        )}
      </div>

      <BotanicalLayer variant="entrance" cfg={cfg} className="pointer-events-none absolute inset-0 z-[3]" />

      {p.mode !== "cover" && playing && (
        <button type="button" className="bd-skip" onClick={skip}>
          {p.skipLabel}
        </button>
      )}
    </div>
  );
}
