"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Musik latar. Browser biasanya menolak autoplay sebelum ada sentuhan; bila ditolak,
 * musik mulai pada sentuhan/klik pertama di halaman. Tombol mengambang untuk mematikan/menyalakan.
 */
export default function MusicPlayer({ src, labelOn, labelOff }: { src: string; labelOn: string; labelOff: string }) {
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const userMuted = useRef(false);
  const playingRef = useRef(false);
  useEffect(() => { playingRef.current = playing; }, [playing]);

  useEffect(() => {
    const a = ref.current;
    if (!a) return;
    a.volume = 0.6;
    const tryPlay = () => {
      if (userMuted.current) return;
      a.play().then(() => setPlaying(true)).catch(() => {});
    };
    tryPlay();
    const onFirst = () => {
      tryPlay();
      window.removeEventListener("pointerdown", onFirst);
      window.removeEventListener("keydown", onFirst);
    };
    window.addEventListener("pointerdown", onFirst);
    window.addEventListener("keydown", onFirst);
    const onVis = () => { if (document.hidden) a.pause(); else if (!userMuted.current && playingRef.current) a.play().catch(() => {}); };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.removeEventListener("pointerdown", onFirst);
      window.removeEventListener("keydown", onFirst);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  function toggle(e: React.MouseEvent) {
    e.stopPropagation();
    const a = ref.current;
    if (!a) return;
    if (playing) {
      userMuted.current = true;
      a.pause();
      setPlaying(false);
    } else {
      userMuted.current = false;
      a.play().then(() => setPlaying(true)).catch(() => {});
    }
  }

  return (
    <>
      <audio ref={ref} src={src} loop preload="auto" />
      <button
        type="button"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={toggle}
        aria-label={playing ? labelOff : labelOn}
        aria-pressed={playing}
        className={`fixed bottom-4 right-4 z-40 flex h-12 w-12 items-center justify-center rounded-full border border-gold-400 bg-ivory-50/95 text-olive-700 shadow-lg backdrop-blur ${playing ? "" : "animate-pulse"}`}
      >
        {playing ? (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden className="animate-[spin_6s_linear_infinite]">
            <circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="2.5" />
          </svg>
        ) : (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <path d="M9 18V5l12-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" /><path d="M2 2l20 20" />
          </svg>
        )}
      </button>
    </>
  );
}
