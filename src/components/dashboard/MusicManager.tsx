"use client";

import { useActionState, useState, useTransition } from "react";
import { setMusicModeAction, uploadMusicAction } from "@/app/dashboard/actions";
import SubmitButton from "@/components/SubmitButton";
import { DASH_EXTRA } from "@/lib/i18n/dashExtra";
import { useLocale } from "./Locale";

type Mode = "default" | "none" | "custom";

export default function MusicManager({ mode, hasCustom, previewUrl }: { mode: Mode; hasCustom: boolean; previewUrl: string | null }) {
  const t = DASH_EXTRA[useLocale()];
  const [cur, setCur] = useState<Mode>(mode);
  const [msg, setMsg] = useState<{ ok?: string; error?: string } | null>(null);
  const [pending, start] = useTransition();
  const [up, upload] = useActionState(uploadMusicAction, null);
  const [fileErr, setFileErr] = useState<string | null>(null);

  function choose(m: Mode) {
    setCur(m);
    setMsg(null);
    if (m === "custom" && !hasCustom) return; // tunggu unggahan
    start(async () => setMsg(await setMusicModeAction(m)));
  }

  return (
    <section className="card space-y-3 p-5" aria-labelledby="music-h">
      <div>
        <h2 id="music-h" className="font-bold text-ink">{t.music}</h2>
        <p className="text-sm text-stone-600">{t.musicHint}</p>
      </div>
      <div role="radiogroup" aria-labelledby="music-h" className="flex flex-wrap gap-2">
        {([["default", t.modeDefault], ["none", t.modeNone], ["custom", t.modeCustom]] as const).map(([m, label]) => (
          <button key={m} type="button" role="radio" aria-checked={cur === m} disabled={pending} onClick={() => choose(m)}
            className={`rounded-lg border px-4 py-2 text-sm font-medium ${cur === m ? "border-olive-600 bg-olive-600 text-white" : "border-stone-200 text-stone-700 hover:bg-stone-100"}`}>
            {label}
          </button>
        ))}
      </div>
      {cur === "custom" && (
        <form action={upload} className="space-y-2 rounded-lg bg-ivory-100 p-3">
          <label htmlFor="music" className="label">{t.uploadLabel}</label>
          <input id="music" name="music" type="file" accept="audio/mpeg,.mp3"
            className="max-w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-olive-100 file:px-3 file:py-2 file:font-semibold file:text-olive-800"
            onChange={(e) => { const f = e.target.files?.[0]; setFileErr(f && f.size > 8 * 1024 * 1024 ? t.tooBig : null); }} />
          <p className="hint">{t.rights}</p>
          <SubmitButton className="btn-secondary btn-sm" pendingText={t.uploading} disabled={!!fileErr}>{t.upload}</SubmitButton>
          {fileErr && <p role="alert" className="text-sm text-red-700">{fileErr}</p>}
          {up?.error && <p role="alert" className="text-sm text-red-700">{up.error}</p>}
          {up?.ok && <p role="status" className="text-sm text-olive-700">{up.ok}</p>}
        </form>
      )}
      {previewUrl && cur === mode && (
        <div>
          <p className="mb-1 text-xs text-stone-500">{t.current}</p>
          <audio controls preload="none" src={previewUrl} className="w-full max-w-md" />
        </div>
      )}
      {msg?.ok && <p role="status" className="text-sm text-olive-700">{msg.ok}</p>}
      {msg?.error && <p role="alert" className="text-sm text-red-700">{msg.error}</p>}
    </section>
  );
}
