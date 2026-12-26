"use client";

// Video prewedding: file unggahan (diputar dengan suara saat diketuk) atau YouTube (dimuat hanya setelah diketuk).
// Musik latar dijeda selama video diputar dan dilanjutkan setelahnya.
import { useRef, useState } from "react";
import type { InvitationVideo } from "@/lib/gallery";

function pauseMusic(): HTMLAudioElement[] {
  const playing = [...document.querySelectorAll("audio")].filter((a) => !a.paused);
  playing.forEach((a) => a.pause());
  return playing;
}

/** prefix: awalan kelas CSS tema ("sk" Sinema Kita, "kp" Kabut Pagi, "ss" Sepucuk Surat, "jb" Jalan Berdua). */
export default function SinemaVideo({ video, poster, failedText, playLabel, prefix = "sk" }: { video: NonNullable<InvitationVideo>; poster: string | null; failedText: string; playLabel: string; prefix?: "sk" | "kp" | "ss" | "jb" }) {
  const ref = useRef<HTMLVideoElement>(null);
  const paused = useRef<HTMLAudioElement[]>([]);
  const [started, setStarted] = useState(false);
  const [failed, setFailed] = useState(false);
  const resume = () => { paused.current.forEach((a) => a.play().catch(() => {})); paused.current = []; };

  if (video.kind === "youtube") {
    return (
      <div className={`${prefix}-screen`}>
        {started ? (
          <iframe src={`https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1&playsinline=1&rel=0`} title={playLabel}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
        ) : (
          <>
            {poster && <img src={poster} alt="" />}
            <button type="button" className={`${prefix}-play`} aria-label={playLabel} onClick={() => { paused.current = pauseMusic(); setStarted(true); }}>
              <span><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l13-7.5z" /></svg></span>
            </button>
          </>
        )}
      </div>
    );
  }

  return (
    <div className={`${prefix}-screen${failed ? ` ${prefix}-failed` : ""}`} data-msg={failedText}>
      {failed && poster && <img src={poster} alt="" />}
      {!failed && (
        <video ref={ref} src={video.url} poster={poster ?? undefined} controls={started} playsInline preload="none"
          onPlay={() => { if (!paused.current.length) paused.current = pauseMusic(); }}
          onPause={resume} onEnded={resume}
          onError={() => { setFailed(true); resume(); }} />
      )}
      {!started && !failed && (
        <button type="button" className={`${prefix}-play`} aria-label={playLabel}
          onClick={() => { setStarted(true); ref.current?.play().catch(() => {}); }}>
          <span><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l13-7.5z" /></svg></span>
        </button>
      )}
    </div>
  );
}
