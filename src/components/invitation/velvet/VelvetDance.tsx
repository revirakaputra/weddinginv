"use client";

import { useEffect, useRef, useState } from "react";
import type { Locale } from "@/lib/format";

// Original rigged silhouettes composited onto the existing ballroom.
const MEDIA = "/themes/tirai-beludru/";
type Framing = { portrait: boolean; fit: "cover" | "contain" | "fill" };

export default function VelvetDance({ locale }: { locale: Locale }) {
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const preference = useRef<boolean | null>(null);
  const [playing, setPlaying] = useState(false);
  const [paintedAsset, setPaintedAsset] = useState<string>();
  const [framing, setFraming] = useState<Framing>({ portrait: false, fit: "cover" });
  const asset = framing.portrait ? "ballroom-reference-waltz-mobile" : "ballroom-reference-waltz";
  const poster = `${MEDIA}${asset}-poster.webp`;

  useEffect(() => {
    const hero = video.current?.parentElement;
    if (!hero) return;
    const observer = new ResizeObserver(([{ contentRect: { width, height } }]) => {
      if (!width || !height) return;
      const aspect = width / height;
      const next: Framing = {
        portrait: aspect < .86,
        fit: aspect < .45 ? "fill" : aspect > 3 ? "contain" : "cover",
      };
      setFraming((previous) => previous.portrait === next.portrait && previous.fit === next.fit ? previous : next);
    });
    observer.observe(hero);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const media = video.current;
    const surface = canvas.current;
    if (!media || !surface) return;
    media.muted = true;
    const context = surface.getContext("2d", { alpha: false });
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const useVideoFrame = typeof media.requestVideoFrameCallback === "function";
    let visible = false;
    let nextFrame: number | undefined;
    let painted = false;

    function paint() {
      if (!context || !surface || !media || media.readyState < 2 || !media.videoWidth) return;
      const scale = Math.min(1, 1120 / media.videoWidth);
      const width = Math.round(media.videoWidth * scale);
      const height = Math.round(media.videoHeight * scale);
      if (surface.width !== width || surface.height !== height) {
        surface.width = width;
        surface.height = height;
      }
      context.drawImage(media, 0, 0, width, height);
      if (!painted) {
        painted = true;
        setPaintedAsset(asset);
      }
    }

    function schedule() {
      if (!context || !media || media.paused || nextFrame !== undefined) return;
      const update = () => {
        nextFrame = undefined;
        paint();
        schedule();
      };
      nextFrame = useVideoFrame ? media.requestVideoFrameCallback(update) : requestAnimationFrame(update);
    }

    function usePoster() {
      painted = false;
      setPlaying(false);
      setPaintedAsset(undefined);
    }

    const sync = () => {
      if (visible && !document.hidden && (preference.current ?? !motion.matches)) {
        void media.play().catch(() => {});
      } else {
        media.pause();
      }
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    }, { threshold: 0.15 });
    observer.observe(surface);
    media.addEventListener("loadeddata", paint);
    media.addEventListener("playing", schedule);
    media.addEventListener("error", usePoster);
    motion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    paint();
    return () => {
      observer.disconnect();
      media.removeEventListener("loadeddata", paint);
      media.removeEventListener("playing", schedule);
      media.removeEventListener("error", usePoster);
      motion.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
      if (nextFrame !== undefined) {
        if (useVideoFrame) media.cancelVideoFrameCallback(nextFrame);
        else cancelAnimationFrame(nextFrame);
      }
      media.pause();
    };
  }, [asset]);

  function toggle() {
    const media = video.current;
    if (!media) return;
    preference.current = media.paused;
    if (media.paused) {
      if (media.error) media.load();
      void media.play().catch(() => {});
    }
    else media.pause();
  }

  const label = locale === "id" ? (playing ? "Jeda video" : "Putar video") : (playing ? "Pause video" : "Play video");
  return (
    <>
      <img className="velvet-dance" src={poster} alt="" style={{ objectFit: framing.fit }} />
      <video key={asset} ref={video} className="velvet-dance velvet-dance-media" aria-hidden="true" loop muted playsInline preload="none"
        src={`${MEDIA}${asset}.mp4`} onPlaying={() => setPlaying(true)} onPause={() => setPlaying(false)} />
      <canvas ref={canvas} className="velvet-dance" aria-hidden="true" data-painted={paintedAsset === asset}
        style={{ objectFit: framing.fit }} />
      <button type="button" className="velvet-dance-toggle" onClick={toggle}>{label}</button>
    </>
  );
}
