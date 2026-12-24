"use client";

// Video prewedding Sinema Kita: link YouTube atau unggah file (maks. 40 MB). Bila keduanya ada, file yang dipakai.
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { videoAction } from "@/app/dashboard/actions";

const MAX = 40 * 1024 * 1024;
const W = {
  id: {
    title: "Video prewedding", body: "Pilih salah satu: tempel link YouTube, atau unggah file video (MP4/MOV/WebM, maks. 40 MB). Tanpa video, bagian video tidak ditampilkan.",
    yt: "Link YouTube", ytPh: "https://youtu.be/…", save: "Simpan link", clear: "Hapus link", saving: "Menyimpan…",
    file: "Unggah file video", uploading: (p: number) => `Mengunggah… ${p}%`, remove: "Hapus video", sure: "Hapus video ini?",
    tooBig: "Ukuran video maksimal 40 MB. Coba kecilkan dulu, atau pakai link YouTube.", failed: "Video gagal diunggah. Coba lagi.",
    current: "Video yang dipakai sekarang", ytNow: (id: string) => `YouTube: ${id}`, fileWins: "File video dipakai; link YouTube diabaikan selama file ada.",
    tip: "Video dari iPhone: agar bisa diputar di semua HP, pilih Pengaturan > Kamera > Format > Paling Kompatibel sebelum merekam, atau pakai link YouTube.",
  },
  en: {
    title: "Prewedding video", body: "Choose one: paste a YouTube link, or upload a video file (MP4/MOV/WebM, max 40 MB). Without a video, the video section is hidden.",
    yt: "YouTube link", ytPh: "https://youtu.be/…", save: "Save link", clear: "Remove link", saving: "Saving…",
    file: "Upload video file", uploading: (p: number) => `Uploading… ${p}%`, remove: "Remove video", sure: "Remove this video?",
    tooBig: "The video must be 40 MB or smaller. Make it smaller first, or use a YouTube link.", failed: "The video could not be uploaded. Try again.",
    current: "Video in use now", ytNow: (id: string) => `YouTube: ${id}`, fileWins: "The video file is used; the YouTube link is ignored while a file exists.",
    tip: "Videos from an iPhone: to play on every phone, choose Settings > Camera > Formats > Most Compatible before recording, or use a YouTube link.",
  },
} as const;

export default function VideoManager({ eventId, youtube, fileUrl, english }: { eventId: string; youtube: string | null; fileUrl: string | null; english?: boolean }) {
  const w = W[english ? "en" : "id"];
  const router = useRouter();
  const [link, setLink] = useState(youtube ? `https://youtu.be/${youtube}` : "");
  const [note, setNote] = useState<{ ok?: string; error?: string } | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [pending, start] = useTransition();
  const input = useRef<HTMLInputElement>(null);

  const save = (value: string) => start(async () => { const r = await videoAction(eventId, { youtube: value }); setNote(r); if (r.ok) router.refresh(); });

  function upload(file: File) {
    setNote(null);
    if (file.size > MAX) return setNote({ error: w.tooBig });
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `/api/video/${eventId}`);
    xhr.setRequestHeader("Content-Type", file.type || "video/mp4");
    xhr.upload.onprogress = (e) => { if (e.lengthComputable) setProgress(Math.round((e.loaded / e.total) * 100)); };
    xhr.onload = () => {
      setProgress(null);
      if (input.current) input.current.value = "";
      let body: { ok?: boolean; error?: string } = {};
      try { body = JSON.parse(xhr.responseText); } catch {}
      if (xhr.status === 200 && body.ok) { setNote({ ok: english ? "Video saved." : "Video tersimpan." }); router.refresh(); }
      else setNote({ error: body.error || w.failed });
    };
    xhr.onerror = () => { setProgress(null); setNote({ error: w.failed }); };
    setProgress(0);
    xhr.send(file);
  }

  return (
    <section className="card space-y-4 p-5">
      <div>
        <h2 className="font-bold text-ink">{w.title}</h2>
        <p className="text-sm text-stone-600">{w.body}</p>
      </div>

      <div className="space-y-2">
        <label className="label" htmlFor="yt-link">{w.yt}</label>
        <div className="flex flex-wrap gap-2">
          <input id="yt-link" className="input min-w-0 flex-1" inputMode="url" placeholder={w.ytPh} value={link} maxLength={300} onChange={(e) => setLink(e.target.value)} />
          <button type="button" className="btn-secondary" disabled={pending} onClick={() => save(link)}>{pending ? w.saving : w.save}</button>
          {youtube && <button type="button" className="rounded-lg px-3 text-sm font-semibold text-red-700 hover:bg-red-50" disabled={pending} onClick={() => { setLink(""); save(""); }}>{w.clear}</button>}
        </div>
      </div>

      <div className="space-y-2">
        <p className="label">{w.file}</p>
        <input ref={input} type="file" accept="video/mp4,video/quicktime,video/webm" disabled={progress !== null} aria-label={w.file}
          className="max-w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-olive-100 file:px-3 file:py-2 file:font-semibold file:text-olive-800"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); }} />
        {progress !== null && (
          <div className="h-2 w-full overflow-hidden rounded-full bg-stone-200" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full bg-olive-600 transition-all" style={{ width: `${progress}%` }} />
          </div>
        )}
        {progress !== null && <p className="text-xs text-stone-600">{w.uploading(progress)}</p>}
        <p className="text-xs text-stone-500">{w.tip}</p>
      </div>

      {note?.error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{note.error}</p>}
      {note?.ok && <p role="status" className="rounded-lg bg-olive-50 px-3 py-2 text-sm text-olive-700">{note.ok}</p>}

      {(fileUrl || youtube) && (
        <div className="space-y-2 rounded-lg border border-stone-200 p-3">
          <p className="text-xs font-semibold text-stone-600">{w.current}</p>
          {fileUrl ? (
            <>
              <video src={fileUrl} controls playsInline preload="metadata" className="w-full max-w-md rounded-lg bg-black" />
              {youtube && <p className="text-xs text-stone-500">{w.fileWins}</p>}
              <button type="button" className="rounded-lg px-3 py-1 text-sm font-semibold text-red-700 hover:bg-red-50" disabled={pending}
                onClick={() => { if (confirm(w.sure)) start(async () => { const r = await videoAction(eventId, "remove-file"); setNote(r); if (r.ok) router.refresh(); }); }}>{w.remove}</button>
            </>
          ) : youtube ? <p className="text-sm">{w.ytNow(youtube)}</p> : null}
        </div>
      )}
    </section>
  );
}
