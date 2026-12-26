"use client";

// Galeri foto Sinema Kita: maksimal 7 foto. Pembeli mengetuk wajah pasangan di tiap foto; titik itu dijaga
// tetap di tengah layar HP tamu. Urutan foto menentukan bagian mana memakai foto mana.
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { galleryPhotoAction, uploadGalleryAction } from "@/app/dashboard/actions";
import SubmitButton from "@/components/SubmitButton";
import { focusPosition, kabutPhotoIndex, KABUT_SLOTS, slotPhotoIndex, SINEMA_SLOTS } from "@/lib/focus";

type Photo = { id: string; url: string; focusX: number; focusY: number };

const W = {
  id: {
    title: "Foto latar", galleryNote: "Bagian Galeri menampilkan semua foto.", jalanPhotos: "Foto (Sebelum hari itu)", jalanNote: "Di tema Jalan Berdua, semua foto tampil di bagian foto dalam bingkai sapuan kuas.", suratNote: "Di tema Sepucuk Surat, foto tampil hitam putih di bingkai oval; foto pertama ada di kartu depan.", surat: { card: "Kartu depan", photos: "Potret kami" }, body: "Unggah 1 sampai 7 foto. Foto pertama jadi pembuka. Lalu ketuk wajah pasangan di tiap foto, supaya pasangan tetap di tengah layar HP tamu.",
    add: "Tambah foto", adding: "Mengunggah…", full: "Sudah 7 foto. Hapus satu untuk menambah.", none: "Belum ada foto. Tanpa foto, undangan memakai latar warna lembut.",
    tap: "Ketuk wajah pasangan", phone: "Di HP tamu", up: "Naik", down: "Turun", del: "Hapus", sure: "Hapus foto ini?", used: "Dipakai di",
    tooBig: "Ukuran foto maksimal 8 MB.", count: (n: number) => `${n}/7 foto`,
    slots: { opening: "Pembuka", couple: "Salam", quote: "Kutipan", events: "Acara", video: "Video", rsvp: "RSVP", closing: "Penutup" },
    kabut: { opening: "Pembuka", names: "Nama", greeting: "Salam", couple: "Mempelai", quote: "Kutipan", events: "Acara", video: "Video", rsvp: "RSVP", gift: "Amplop", closing: "Penutup" },
  },
  en: {
    title: "Background photos", galleryNote: "The Gallery section shows every photo.", jalanPhotos: "Photos (Before the day)", jalanNote: "In Jalan Berdua, every photo shows in the photo section in a brushstroke frame.", suratNote: "In Sepucuk Surat, photos show in black and white in oval frames; the first one is on the front card.", surat: { card: "Front card", photos: "Our portraits" }, body: "Upload 1 to 7 photos. The first one is the opening. Then tap the couple's faces in each photo so they stay centred on guests' phones.",
    add: "Add photo", adding: "Uploading…", full: "7 photos already. Remove one to add another.", none: "No photos yet. Without photos, the invitation uses a soft colour background.",
    tap: "Tap the couple's faces", phone: "On a guest's phone", up: "Up", down: "Down", del: "Remove", sure: "Remove this photo?", used: "Used in",
    tooBig: "The photo must be 8 MB or smaller.", count: (n: number) => `${n}/7 photos`,
    slots: { opening: "Opening", couple: "Greeting", quote: "Quote", events: "Events", video: "Video", rsvp: "RSVP", closing: "Closing" },
    kabut: { opening: "Opening", names: "Names", greeting: "Greeting", couple: "Couple", quote: "Quote", events: "Events", video: "Video", rsvp: "RSVP", gift: "Gift", closing: "Closing" },
  },
} as const;

function PhoneCrop({ url, fx, fy }: { url: string; fx: number; fy: number }) {
  const [size, setSize] = useState<[number, number] | null>(null);
  const ref = useRef<HTMLImageElement>(null);
  // Foto bisa sudah selesai dimuat sebelum React aktif, jadi ukurannya juga dibaca saat komponen dipasang.
  useEffect(() => { const im = ref.current; if (im?.complete && im.naturalWidth) setSize([im.naturalWidth, im.naturalHeight]); }, [url]);
  // Bingkai 9 × 19,5 seperti HP modern.
  const pos = size ? focusPosition(size[0], size[1], 90, 195, fx, fy) : { x: fx, y: fy };
  return (
    <div className="relative h-[156px] w-[72px] overflow-hidden rounded-[14px] border-2 border-stone-800 bg-stone-200 shadow-sm">
      <img ref={ref} src={url} alt="" className="h-full w-full object-cover" style={{ objectPosition: `${pos.x}% ${pos.y}%` }}
        onLoad={(e) => setSize([e.currentTarget.naturalWidth, e.currentTarget.naturalHeight])} />
      <span className="pointer-events-none absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/80 ring-1 ring-black/30" />
    </div>
  );
}

function Item({ eventId, p, i, n, l, theme, onDone }: { eventId: string; p: Photo; i: number; n: number; l: "id" | "en"; theme: string; onDone: (msg: { ok?: string; error?: string }) => void }) {
  const w = W[l];
  const [focus, setFocus] = useState({ x: p.focusX, y: p.focusY });
  const [pending, start] = useTransition();
  useEffect(() => setFocus({ x: p.focusX, y: p.focusY }), [p.focusX, p.focusY]);
  const used = theme === "jalan-berdua"
    ? [w.jalanPhotos]
    : theme.startsWith("sepucuk-")
    ? (i === 0 ? [w.surat.card, w.surat.photos] : [w.surat.photos])
    : theme === "kabut-pagi"
    ? KABUT_SLOTS.filter((s) => kabutPhotoIndex(s, n) === i).map((s) => w.kabut[s])
    : SINEMA_SLOTS.filter((_, s) => slotPhotoIndex(s, n) === i).map((s) => w.slots[s]);
  const run = (op: Parameters<typeof galleryPhotoAction>[2]) => start(async () => onDone(await galleryPhotoAction(eventId, p.id, op)));

  function pick(e: React.MouseEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    const f = { x: Math.round(((e.clientX - r.left) / r.width) * 100), y: Math.round(((e.clientY - r.top) / r.height) * 100) };
    setFocus(f);
    run(f);
  }
  return (
    <li className={`rounded-xl border border-stone-200 p-3 ${pending ? "opacity-70" : ""}`}>
      <div className="flex flex-wrap items-start gap-4">
        <div className="min-w-0 flex-1">
          <p className="mb-1 text-xs font-semibold text-stone-600">#{i + 1} · {w.tap}</p>
          <div role="button" tabIndex={0} aria-label={w.tap} onClick={pick}
            className="relative cursor-crosshair overflow-hidden rounded-lg border border-stone-200" style={{ maxWidth: 320 }}>
            <img src={p.url} alt="" className="block w-full select-none" draggable={false} />
            <span className="pointer-events-none absolute h-7 w-7 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_2px_rgba(0,0,0,0.45)]"
              style={{ left: `${focus.x}%`, top: `${focus.y}%` }} />
          </div>
          <p className="mt-1 text-xs text-stone-500">{w.used}: {used.join(", ")}</p>
        </div>
        <div className="text-center">
          <PhoneCrop url={p.url} fx={focus.x} fy={focus.y} />
          <p className="mt-1 text-[11px] text-stone-500">{w.phone}</p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="btn-secondary px-3 py-1 text-sm" disabled={pending || i === 0} onClick={() => run("up")}>↑ {w.up}</button>
        <button type="button" className="btn-secondary px-3 py-1 text-sm" disabled={pending || i === n - 1} onClick={() => run("down")}>↓ {w.down}</button>
        <button type="button" className="ml-auto rounded-lg px-3 py-1 text-sm font-semibold text-red-700 hover:bg-red-50" disabled={pending}
          onClick={() => { if (confirm(w.sure)) run("delete"); }}>{w.del}</button>
      </div>
    </li>
  );
}

export default function GalleryManager({ eventId, photos, english, theme = "sinema-kita" }: { eventId: string; photos: Photo[]; english?: boolean; theme?: string }) {
  const l = english ? "en" : "id";
  const w = W[l];
  const router = useRouter();
  const [state, upload] = useActionState(uploadGalleryAction, null);
  const [note, setNote] = useState<{ ok?: string; error?: string } | null>(null);
  const [fileErr, setFileErr] = useState<string | null>(null);
  const full = photos.length >= 7;
  useEffect(() => { if (state) setNote(state); }, [state]);

  return (
    <section className="card space-y-4 p-5">
      <div>
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-bold text-ink">{w.title}</h2>
          <span className="text-xs text-stone-500">{w.count(photos.length)}</span>
        </div>
        <p className="text-sm text-stone-600">{w.body}{theme === "kabut-pagi" ? ` ${w.galleryNote}` : theme.startsWith("sepucuk-") ? ` ${w.suratNote}` : theme === "jalan-berdua" ? ` ${w.jalanNote}` : ""}</p>
      </div>
      {full ? <p className="text-sm text-stone-600">{w.full}</p> : (
        <form action={upload} className="flex flex-wrap items-center gap-3">
          <input type="hidden" name="eventId" value={eventId} />
          <input type="file" name="photo" accept="image/jpeg,image/png,image/webp" aria-label={w.add}
            className="max-w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-olive-100 file:px-3 file:py-2 file:font-semibold file:text-olive-800"
            onChange={(e) => { const f = e.target.files?.[0]; setFileErr(f && f.size > 8 * 1024 * 1024 ? w.tooBig : null); }} />
          <SubmitButton pendingText={w.adding} disabled={!!fileErr}>{w.add}</SubmitButton>
        </form>
      )}
      {fileErr && <p role="alert" className="text-sm text-red-700">{fileErr}</p>}
      {note?.error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{note.error}</p>}
      {note?.ok && <p role="status" className="rounded-lg bg-olive-50 px-3 py-2 text-sm text-olive-700">{note.ok}</p>}
      {photos.length === 0 ? (
        <div className="rounded-lg border border-dashed border-stone-300 p-6 text-center text-sm text-stone-500">{w.none}</div>
      ) : (
        <ol className="space-y-3">
          {photos.map((p, i) => (
            <Item key={p.id} eventId={eventId} p={p} i={i} n={photos.length} l={l} theme={theme} onDone={(m) => { setNote(m); router.refresh(); }} />
          ))}
        </ol>
      )}
    </section>
  );
}
