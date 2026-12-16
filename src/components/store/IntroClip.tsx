"use client";

import { useEffect, useRef, useState } from "react";

/** Klip intro yang berulang di kartu desain. Hanya diunduh dan diputar saat kartunya terlihat di layar. */
export default function IntroClip({ src, pauseLabel, playLabel }: { src: string; pauseLabel: string; playLabel: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const [visible, setVisible] = useState(false);
  const [paused, setPaused] = useState(true);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    setPaused(matchMedia("(prefers-reduced-motion: reduce)").matches || !!saveData);
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.35 });
    observer.observe(video.current!);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const v = video.current!;
    if (!visible || paused) { v.pause(); return; }
    // Mode Daya Rendah di iPhone menolak putar otomatis: gambar diam tetap tampil, lalu dicoba lagi saat layar disentuh.
    const play = () => { v.play().then(stop, () => {}); };
    const stop = () => removeEventListener("touchend", play);
    addEventListener("touchend", play, { passive: true });
    play();
    return stop;
  }, [visible, paused]);

  return (
    <>
      <video ref={video} src={src} muted loop playsInline preload="none" aria-hidden="true" tabIndex={-1} onPlaying={() => setShown(true)}
        className={`pointer-events-none absolute inset-0 z-[1] h-full w-full object-cover transition-opacity duration-500 ${shown ? "opacity-100" : "opacity-0"}`} />
      <button type="button" onClick={() => setPaused(!paused)} aria-label={paused ? playLabel : pauseLabel}
        className="absolute bottom-1 right-1 z-[2] flex h-11 w-11 items-center justify-center">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ink/55 text-white transition hover:bg-ink/80">
          <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden>
            {paused ? <path d="M3 1.2v9.6L10.5 6z" /> : <path d="M2 1h3v10H2zM7 1h3v10H7z" />}
          </svg>
        </span>
      </button>
    </>
  );
}
