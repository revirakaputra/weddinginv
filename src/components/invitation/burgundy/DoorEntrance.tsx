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
import { cameraThrough, openDoors, setOpened, type SceneEls } from "./cinematic";
import { BotanicalLayer } from "./layers";
import "@fontsource/great-vibes/400.css";
import "@fontsource/montserrat/400.css";
import "@fontsource/montserrat/600.css";
import "./burgundy.css";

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
  const light = useRef<HTMLDivElement>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [playing, setPlaying] = useState(false);

  function els(): SceneEls | null {
    const r = root.current;
    if (!r || !light.current) return null;
    const q = <T extends HTMLElement>(s: string) => r.querySelector<T>(s)!;
    return {
      root: r,
      bg: q(".bd-entrance-bg"),
      scene: q(".bd-scene"),
      doorL: q("[data-door=left]"),
      doorR: q("[data-door=right]"),
      seam: q(".bd-seam"),
      room: q(".bd-room"),
      roomArt: q(".bd-room img"),
      light: light.current,
      copy: Array.from(r.querySelectorAll<HTMLElement>("[data-intro]")),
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
    const content = p.contentId ? document.getElementById(p.contentId) : null;
    if (done) {
      content?.focus({ preventScroll: true });
      return;
    }
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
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
    const tl = gsap.timeline({ onComplete: finish });
    if (p.token && reducedMotion()) tl.to(e.root, { autoAlpha: 0, duration: 0.8 }, 0.3);
    else cameraThrough(tl, e, cfg, 0.15);
    tlRef.current = tl;
    return () => {
      tl.kill();
    };
  }, [p.mode, p.continueId]);

  useEffect(() => () => { tlRef.current?.kill(); }, []);

  function play(e: SceneEls, whole: boolean, onDoorsOpen?: () => void) {
    const T = cfg.timing;
    const tl = gsap.timeline({ onComplete: whole ? finish : undefined });
    openDoors(tl, e, cfg);
    // Pratinjau (tanpa token) selalu memutar animasi penuh; halaman tamu menghormati "kurangi gerakan".
    if (whole && p.token && reducedMotion()) {
      tl.to(e.root, { autoAlpha: 0, duration: 0.8 }, T.doorsEnd);
    } else if (whole) {
      cameraThrough(tl, e, cfg, T.camera);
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
      play(e, true);
      return;
    }

    // Perubahan cookie dari server action dapat langsung mengganti halaman sampul.
    // Selesaikan ayunan dan simpan posisi pintu sebelum meminta aktivasi.
    setBusy(true);
    await new Promise<void>((resolve) => play(e, false, resolve));
    const key = continueKey(p.continueId);
    try {
      sessionStorage.setItem(key, String(Date.now()));
    } catch {}
    let ok = false;
    try {
      ok = (await activateInvitationAction(p.token ?? "")).ok;
    } catch {}
    if (!ok) {
      try {
        sessionStorage.removeItem(key);
      } catch {}
      tlRef.current?.reverse();
      setBusy(false);
      setPlaying(false);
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
  const doorStyle = { "--bd-door-art": `url("${cfg.assets.doors}")` } as React.CSSProperties;

  const button = (
    <button type="submit" className="bd-open-btn" disabled={busy || playing} data-intro autoFocus>
      {busy ? p.openingLabel : p.openLabel}
    </button>
  );

  return (
    <>
      <div ref={root} className="bd-entrance" role="dialog" aria-modal="true" aria-label={p.dialogLabel}>
        <div className="bd-entrance-bg" data-depth="0.3" aria-hidden>
          <img src={cfg.assets.backdrop} alt="" fetchPriority="high" />
        </div>
        <BotanicalLayer variant="entrance" cfg={cfg} />
        <div className="bd-stage">
          <div className="bd-stage-title" data-intro>
            <p className="bd-kicker">{p.kicker}</p>
            <p className="bd-script bd-stage-names">
              <span>{a}</span>
              {b && <><span className="bd-stage-amp">&amp;</span><span>{b}</span></>}
            </p>
          </div>

          <div className="bd-scene" style={doorStyle} aria-hidden="true">
            <div className="bd-doorway">
              <div className="bd-room"><img src={cfg.assets.room} alt="" /></div>
              <div className="bd-door" data-door="left" />
              <div className="bd-door" data-door="right" />
              <div className="bd-seam" />
            </div>
            <div className="bd-jamb" />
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

        {p.mode !== "cover" && playing && (
          <button type="button" className="bd-skip" onClick={skip}>
            {p.skipLabel}
          </button>
        )}
      </div>
      <div ref={light} className="bd-transition-light" aria-hidden="true" />
    </>
  );
}
