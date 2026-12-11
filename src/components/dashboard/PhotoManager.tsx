"use client";

import { useActionState, useEffect, useState } from "react";
import { saveFocusAction, uploadPhotoAction } from "@/app/dashboard/actions";
import SubmitButton from "@/components/SubmitButton";

const PREVIEWS = [
  { key: "laptop", label: "Laptop", cls: "aspect-[3/4] w-28 rounded-t-full" },
  { key: "tablet", label: "Tablet", cls: "aspect-[16/8] w-48 rounded-lg" },
  { key: "hp", label: "HP", cls: "aspect-[4/5] w-24 rounded-t-full" },
];

export default function PhotoManager({ url, focusX, focusY }: { url: string | null; focusX: number; focusY: number }) {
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
        <h2 className="font-bold text-ink">Foto sampul pasangan</h2>
        <p className="text-sm text-stone-600">Satu foto dipakai untuk semua link tamu. JPG/PNG/WebP, maksimal 8 MB. Foto akan dioptimalkan otomatis.</p>
      </div>

      <form action={upload} className="flex flex-wrap items-center gap-3">
        <input
          type="file"
          name="photo"
          accept="image/jpeg,image/png,image/webp"
          aria-label="Pilih foto sampul"
          className="max-w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-olive-100 file:px-3 file:py-2 file:font-semibold file:text-olive-800"
          onChange={(e) => {
            const f = e.target.files?.[0];
            setFileErr(null);
            if (!f) return setLocalPreview(null);
            if (f.size > 8 * 1024 * 1024) setFileErr("Ukuran foto melebihi 8 MB.");
            setLocalPreview(URL.createObjectURL(f));
          }}
        />
        <SubmitButton pendingText="Mengunggah…" disabled={!!fileErr}>{url ? "Ganti foto" : "Unggah foto"}</SubmitButton>
      </form>
      {fileErr && <p role="alert" className="text-sm text-red-700">{fileErr}</p>}
      {upState?.error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{upState.error}</p>}
      {upState?.ok && <p role="status" className="rounded-lg bg-olive-50 px-3 py-2 text-sm text-olive-700">{upState.ok}</p>}
      {localPreview && <p className="text-xs text-amber-700">Foto baru belum tersimpan. Tekan “{url ? "Ganti foto" : "Unggah foto"}”.</p>}

      {url ? (
        <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_auto]">
          <div>
            <p className="label">Titik fokus (klik bagian wajah)</p>
            <div
              role="slider"
              aria-valuenow={focus.x}
              tabIndex={0}
              aria-label="Titik fokus foto. Gunakan tombol panah untuk menggeser."
              aria-valuetext={`Horizontal ${focus.x}%, vertikal ${focus.y}%`}
              onClick={pick}
              onKeyDown={nudge}
              className="relative cursor-crosshair overflow-hidden rounded-lg border border-stone-200"
            >
              <img src={url} alt="Foto sampul saat ini" className="block w-full select-none" draggable={false} />
              <span className="pointer-events-none absolute h-8 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_2px_rgba(0,0,0,0.4)]" style={{ left: `${focus.x}%`, top: `${focus.y}%` }} />
            </div>
            <form action={saveFocus} className="mt-3 flex flex-wrap items-center gap-3">
              <input type="hidden" name="x" value={focus.x} />
              <input type="hidden" name="y" value={focus.y} />
              <SubmitButton className="btn-secondary" pendingText="Menyimpan…">Simpan titik fokus</SubmitButton>
              {fState?.ok && <span role="status" className="text-sm text-olive-700">{fState.ok}</span>}
              {fState?.error && <span role="alert" className="text-sm text-red-700">{fState.error}</span>}
            </form>
          </div>
          <div>
            <p className="label">Hasil crop</p>
            <div className="flex flex-wrap items-end gap-4">
              {PREVIEWS.map((p) => (
                <figure key={p.key} className="text-center">
                  <div className={`overflow-hidden border-2 border-gold-400 ${p.cls}`}>
                    <img src={url} alt="" className="h-full w-full object-cover" style={{ objectPosition: pos }} />
                  </div>
                  <figcaption className="mt-1 text-xs text-stone-500">{p.label}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-stone-300 p-6 text-center text-sm text-stone-500">
          {localPreview ? <img src={localPreview} alt="Pratinjau foto yang dipilih" className="mx-auto max-h-60 rounded" /> : "Belum ada foto. Sampai foto diunggah, undangan memakai desain tipografi."}
        </div>
      )}
    </section>
  );
}
