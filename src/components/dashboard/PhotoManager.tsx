"use client";

import { useActionState, useEffect, useState } from "react";
import { saveFocusAction, uploadPhotoAction } from "@/app/dashboard/actions";
import SubmitButton from "@/components/SubmitButton";
import { useDash } from "./Locale";

const PREVIEWS = [
  { key: "laptop" as const, cls: "aspect-[3/4] w-28 rounded-t-full" },
  { key: "tablet" as const, cls: "aspect-[16/8] w-48 rounded-lg" },
  { key: "hp" as const, cls: "aspect-[4/5] w-24 rounded-t-full" },
];

export default function PhotoManager({ url, focusX, focusY }: { url: string | null; focusX: number; focusY: number }) {
  const t = useDash();
  const [upState, upload] = useActionState(uploadPhotoAction, null);
  const [fState, saveFocus] = useActionState(saveFocusAction, null);
  const [focus, setFocus] = useState({ x: focusX, y: focusY });
  const [localPreview, setLocalPreview] = useState<string | null>(null);
  const [fileErr, setFileErr] = useState<string | null>(null);

  useEffect(() => setFocus({ x: focusX, y: focusY }), [focusX, focusY, url]);
  useEffect(() => {
    if (upState?.ok) setLocalPreview(null);
  }, [upState]);

  function pick(e: React.MouseEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    setFocus({ x: Math.round(((e.clientX - r.left) / r.width) * 100), y: Math.round(((e.clientY - r.top) / r.height) * 100) });
  }
  function nudge(e: React.KeyboardEvent) {
    const d = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }[e.key];
    if (!d) return;
    e.preventDefault();
    setFocus((f) => ({ x: Math.min(100, Math.max(0, f.x + d[0])), y: Math.min(100, Math.max(0, f.y + d[1])) }));
  }
  const pos = `${focus.x}% ${focus.y}%`;

  return (
    <section className="card space-y-4 p-5">
      <div>
        <h2 className="font-bold text-ink">{t.photo.title}</h2>
        <p className="text-sm text-stone-600">{t.photo.body}</p>
      </div>

      <form action={upload} className="flex flex-wrap items-center gap-3">
        <input
          type="file"
          name="photo"
          accept="image/jpeg,image/png,image/webp"
          aria-label={t.photo.choose}
          className="max-w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-olive-100 file:px-3 file:py-2 file:font-semibold file:text-olive-800"
          onChange={(e) => {
            const f = e.target.files?.[0];
            setFileErr(null);
            if (!f) return setLocalPreview(null);
            if (f.size > 8 * 1024 * 1024) setFileErr(t.photo.tooBig);
            setLocalPreview(URL.createObjectURL(f));
          }}
        />
        <SubmitButton pendingText={t.photo.uploading} disabled={!!fileErr}>{url ? t.photo.replace : t.photo.upload}</SubmitButton>
      </form>
      {fileErr && <p role="alert" className="text-sm text-red-700">{fileErr}</p>}
      {upState?.error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{upState.error}</p>}
      {upState?.ok && <p role="status" className="rounded-lg bg-olive-50 px-3 py-2 text-sm text-olive-700">{upState.ok}</p>}
      {localPreview && <p className="text-xs text-amber-700">{t.photo.unsaved(url ? t.photo.replace : t.photo.upload)}</p>}

      {url ? (
        <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_auto]">
          <div>
            <p className="label">{t.photo.focus}</p>
            <div
              role="slider"
              aria-valuenow={focus.x}
              tabIndex={0}
              aria-label={t.photo.focusAria}
              aria-valuetext={t.photo.focusText(focus.x, focus.y)}
              onClick={pick}
              onKeyDown={nudge}
              className="relative cursor-crosshair overflow-hidden rounded-lg border border-stone-200"
            >
              <img src={url} alt={t.photo.current} className="block w-full select-none" draggable={false} />
              <span className="pointer-events-none absolute h-8 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_2px_rgba(0,0,0,0.4)]" style={{ left: `${focus.x}%`, top: `${focus.y}%` }} />
            </div>
            <form action={saveFocus} className="mt-3 flex flex-wrap items-center gap-3">
              <input type="hidden" name="x" value={focus.x} />
              <input type="hidden" name="y" value={focus.y} />
              <SubmitButton className="btn-secondary" pendingText={t.photo.saving}>{t.photo.saveFocus}</SubmitButton>
              {fState?.ok && <span role="status" className="text-sm text-olive-700">{fState.ok}</span>}
              {fState?.error && <span role="alert" className="text-sm text-red-700">{fState.error}</span>}
            </form>
          </div>
          <div>
            <p className="label">{t.photo.crop}</p>
            <div className="flex flex-wrap items-end gap-4">
              {PREVIEWS.map((p) => (
                <figure key={p.key} className="text-center">
                  <div className={`overflow-hidden border-2 border-gold-400 ${p.cls}`}>
                    <img src={url} alt="" className="h-full w-full object-cover" style={{ objectPosition: pos }} />
                  </div>
                  <figcaption className="mt-1 text-xs text-stone-500">{t.photo.devices[p.key]}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-stone-300 p-6 text-center text-sm text-stone-500">
          {localPreview ? <img src={localPreview} alt={t.photo.pickedAlt} className="mx-auto max-h-60 rounded" /> : t.photo.none}
        </div>
      )}
    </section>
  );
}
