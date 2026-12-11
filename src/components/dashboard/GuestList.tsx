"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import { guestAction } from "@/app/dashboard/actions";
import { salutation as makeSalutation } from "@/lib/format";

export type GuestItem = {
  id: string;
  name: string;
  pax: number;
  customSalutation: string;
  salutation: string;
  url: string;
  sent: boolean;
  activated: boolean;
  rsvp: "belum" | "hadir" | "tidak";
  rsvpSource: "tamu" | "manual" | null;
  help: boolean;
};

const FILTERS = [
  { key: "semua", label: "Semua" },
  { key: "belum-dikirim", label: "Belum dikirim" },
  { key: "belum-menjawab", label: "Belum menjawab" },
  { key: "hadir", label: "Hadir" },
  { key: "tidak", label: "Tidak hadir" },
  { key: "bantuan", label: "Minta bantuan" },
] as const;
type FilterKey = (typeof FILTERS)[number]["key"];

function waText(g: GuestItem, couple: string) {
  return `Kepada Yth.\n${g.salutation}\n\nTanpa mengurangi rasa hormat, kami mengundang Anda untuk hadir di acara pernikahan kami, ${couple}.\n\nUndangan pribadi untuk ${g.pax} orang:\n${g.url}\n\nMohon buka link melalui browser yang ingin Anda gunakan kembali, karena undangan akan terkunci pada browser tersebut.\n\nTerima kasih.`;
}

export default function GuestList({ items, couple }: { items: GuestItem[]; couple: string }) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<FilterKey>("semua");
  const [toast, setToast] = useState<{ ok?: string; error?: string } | null>(null);

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return items.filter((g) => {
      if (s && !g.name.toLowerCase().includes(s) && !g.salutation.toLowerCase().includes(s)) return false;
      switch (filter) {
        case "belum-dikirim": return !g.sent;
        case "belum-menjawab": return g.rsvp === "belum";
        case "hadir": return g.rsvp === "hadir";
        case "tidak": return g.rsvp === "tidak";
        case "bantuan": return g.help;
        default: return true;
      }
    });
  }, [items, q, filter]);

  if (items.length === 0) {
    return (
      <div className="card p-8 text-center">
        <p className="font-semibold text-ink">Belum ada tamu</p>
        <p className="mt-1 text-sm text-stone-600">Tekan “Tambah tamu pertama” di atas, atau tempel daftar dari Excel sekaligus.</p>
      </div>
    );
  }

  return (
    <section className="space-y-3" aria-label="Daftar tamu">
      <div className="card space-y-3 p-3">
        <div>
          <label htmlFor="cari-tamu" className="sr-only">Cari tamu</label>
          <input id="cari-tamu" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari nama tamu…" className="input" />
        </div>
        <div className="-mx-1 flex flex-wrap gap-1.5" role="group" aria-label="Filter tamu">
          {FILTERS.map((f) => (
            <button key={f.key} type="button" aria-pressed={filter === f.key} onClick={() => setFilter(f.key)}
              className={`rounded-full px-3 py-1 text-xs font-medium ${filter === f.key ? "bg-olive-600 text-white" : "bg-stone-100 text-stone-700 hover:bg-stone-200"}`}>
              {f.label}
              {f.key === "bantuan" && items.some((g) => g.help) ? ` (${items.filter((g) => g.help).length})` : ""}
            </button>
          ))}
        </div>
      </div>

      {toast && (
        <p role={toast.error ? "alert" : "status"} className={`rounded-lg px-3 py-2 text-sm ${toast.error ? "bg-red-50 text-red-700" : "bg-olive-50 text-olive-700"}`}>
          {toast.error ?? toast.ok}
        </p>
      )}

      {shown.length === 0 ? (
        <p className="card p-6 text-center text-sm text-stone-600">Tidak ada tamu yang cocok dengan pencarian/filter.</p>
      ) : (
        <ul className="space-y-2">
          {shown.map((g) => <GuestRow key={g.id} g={g} couple={couple} onResult={setToast} />)}
        </ul>
      )}
    </section>
  );
}

function Pill({ on, yes, no, tone }: { on: boolean; yes: string; no: string; tone: string }) {
  return <span className={`badge ${on ? tone : "bg-stone-100 text-stone-600"}`}>{on ? yes : no}</span>;
}

function GuestRow({ g, couple, onResult }: { g: GuestItem; couple: string; onResult: (r: { ok?: string; error?: string }) => void }) {
  const [pending, start] = useTransition();
  const [copied, setCopied] = useState(false);
  const editRef = useRef<HTMLDialogElement>(null);
  const confirmRef = useRef<HTMLDialogElement>(null);
  const [confirmOp, setConfirmOp] = useState<null | "reset" | "replace" | "delete">(null);
  const [edit, setEdit] = useState({ name: g.name, pax: String(g.pax), salutation: g.customSalutation });
  const [editErr, setEditErr] = useState<string | null>(null);

  function run(op: Parameters<typeof guestAction>[1], payload?: Parameters<typeof guestAction>[2], after?: () => void) {
    start(async () => {
      try {
        const r = await guestAction(g.id, op, payload);
        onResult(r);
        if (!r.error) after?.();
      } catch {
        onResult({ error: "Koneksi bermasalah. Coba lagi." });
      }
    });
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(g.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Salin link ini:", g.url);
    }
  }

  const rsvpLabel = { belum: "Belum merespons", hadir: "Hadir", tidak: "Tidak hadir" }[g.rsvp];
  const rsvpTone = { belum: "bg-stone-100 text-stone-600", hadir: "bg-olive-100 text-olive-800", tidak: "bg-rose-50 text-rose-700" }[g.rsvp];
  const confirmText = {
    reset: { title: "Reset akses?", body: "Sesi browser yang sedang aktif dicabut. Link, nama, dan RSVP tetap sama. Browser berikutnya yang menekan “Buka Undangan” akan mendapatkan akses.", cta: "Reset akses" },
    replace: { title: "Ganti link?", body: "Link lama langsung tidak berlaku dan sesi browser dicabut. Link baru dibuat untuk penerima yang sama tanpa menambah pemakaian kuota. Anda perlu mengirim ulang link baru.", cta: "Ganti link" },
    delete: { title: "Hapus tamu?", body: "Tamu dihapus dan 1 kuota link dikembalikan. Hanya bisa untuk tamu yang belum dikirimi, belum membuka, dan belum menjawab.", cta: "Hapus" },
  };

  return (
    <li className={`card p-3 ${pending ? "opacity-70" : ""}`}>
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-ink break-words">{g.salutation}</p>
          <p className="text-xs text-stone-500">
            {g.name !== g.salutation && <>{g.name} · </>}
            {g.pax} orang
          </p>
          <div className="mt-1.5 flex flex-wrap gap-1">
            <Pill on={g.sent} yes="Sudah dikirim" no="Belum dikirim" tone="bg-sky-50 text-sky-700" />
            <Pill on={g.activated} yes="Sudah diaktifkan" no="Belum diaktifkan" tone="bg-amber-50 text-amber-800" />
            <span className={`badge ${rsvpTone}`}>{rsvpLabel}{g.rsvpSource === "manual" ? " (manual)" : ""}</span>
            {g.help && <span className="badge bg-red-50 text-red-700">Minta reset</span>}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <label className="flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-stone-200 px-2.5 text-xs font-medium">
            <input type="checkbox" checked={g.sent} disabled={pending} onChange={(e) => run(e.target.checked ? "sent" : "unsent")} className="h-4 w-4 accent-olive-600" />
            Sudah dikirim
          </label>
          <button type="button" className="btn-secondary btn-sm" onClick={copy}>{copied ? "Tersalin ✓" : "Salin link"}</button>
          <a className="btn-sm btn bg-[#1f8f4e] text-white hover:bg-[#187a41]" href={`https://wa.me/?text=${encodeURIComponent(waText(g, couple))}`} target="_blank" rel="noopener noreferrer">
            WhatsApp
          </a>
          <details className="relative">
            <summary className="btn-secondary btn-sm cursor-pointer list-none">Lainnya ▾</summary>
            <div className="absolute right-0 z-20 mt-1 w-56 rounded-lg border border-stone-200 bg-white p-1 shadow-lg">
              <MenuItem onClick={() => { setEdit({ name: g.name, pax: String(g.pax), salutation: g.customSalutation }); setEditErr(null); editRef.current?.showModal(); }}>Edit tamu</MenuItem>
              <a className="block rounded px-3 py-2 text-sm hover:bg-stone-100" href={`/pratinjau/tamu/${g.id}`} target="_blank">Pratinjau undangan ↗</a>
              <div className="my-1 border-t border-stone-100" />
              <p className="px-3 pt-1 text-[11px] font-semibold uppercase text-stone-400">Catat RSVP manual</p>
              {(["hadir", "tidak", "belum"] as const).map((v) => (
                <MenuItem key={v} disabled={g.rsvp === v} onClick={() => run("rsvp", { rsvp: v })}>
                  {v === "hadir" ? "Hadir" : v === "tidak" ? "Tidak hadir" : "Kosongkan jawaban"}
                </MenuItem>
              ))}
              <div className="my-1 border-t border-stone-100" />
              <MenuItem onClick={() => { setConfirmOp("reset"); confirmRef.current?.showModal(); }}>Reset akses</MenuItem>
              <MenuItem onClick={() => { setConfirmOp("replace"); confirmRef.current?.showModal(); }}>Ganti link</MenuItem>
              {!g.sent && !g.activated && g.rsvp === "belum" && (
                <MenuItem danger onClick={() => { setConfirmOp("delete"); confirmRef.current?.showModal(); }}>Hapus tamu</MenuItem>
              )}
            </div>
          </details>
        </div>
      </div>

      <dialog ref={editRef} className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-xl p-0 backdrop:bg-black/40" aria-labelledby={`edit-${g.id}`}>
        <form
          method="dialog"
          className="space-y-4 p-5"
          onSubmit={(e) => {
            e.preventDefault();
            const pax = Number(edit.pax);
            if (!edit.name.trim()) return setEditErr("Nama wajib diisi.");
            if (!Number.isInteger(pax) || pax < 1 || pax > 50) return setEditErr("Jumlah orang harus 1–50.");
            run("edit", { name: edit.name, pax, salutation: edit.salutation }, () => editRef.current?.close());
          }}
        >
          <h3 id={`edit-${g.id}`} className="text-lg font-bold">Edit tamu</h3>
          <div>
            <label className="label" htmlFor={`en-${g.id}`}>Nama penerima</label>
            <input id={`en-${g.id}`} className="input" value={edit.name} maxLength={120} onChange={(e) => setEdit({ ...edit, name: e.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor={`ep-${g.id}`}>Jumlah orang</label>
            <input id={`ep-${g.id}`} className="input" type="number" min={1} max={50} value={edit.pax} onChange={(e) => setEdit({ ...edit, pax: e.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor={`es-${g.id}`}>Sapaan khusus (opsional)</label>
            <input id={`es-${g.id}`} className="input" value={edit.salutation} maxLength={120} placeholder={makeSalutation(edit.name || "Nama", Number(edit.pax) || 1)} onChange={(e) => setEdit({ ...edit, salutation: e.target.value })} />
            <p className="hint">Contoh “Amar &amp; Nabila”. Mengganti sapaan tidak mengubah kuota atau link.</p>
          </div>
          {editErr && <p role="alert" className="text-sm text-red-700">{editErr}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-secondary" onClick={() => editRef.current?.close()}>Batal</button>
            <button type="submit" className="btn-primary" disabled={pending}>{pending ? "Menyimpan…" : "Simpan"}</button>
          </div>
        </form>
      </dialog>

      <dialog ref={confirmRef} className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-xl p-0 backdrop:bg-black/40" aria-labelledby={`cf-${g.id}`}>
        {confirmOp && (
          <div className="space-y-3 p-5">
            <h3 id={`cf-${g.id}`} className="text-lg font-bold">{confirmText[confirmOp].title}</h3>
            <p className="text-sm text-stone-700"><strong>{g.salutation}</strong></p>
            <p className="text-sm text-stone-700">{confirmText[confirmOp].body}</p>
            <div className="flex justify-end gap-2">
              <button type="button" className="btn-secondary" onClick={() => confirmRef.current?.close()}>Batal</button>
              <button
                type="button"
                disabled={pending}
                className={confirmOp === "delete" ? "btn-danger" : "btn-primary"}
                onClick={() => run(confirmOp, undefined, () => confirmRef.current?.close())}
              >
                {pending ? "Memproses…" : confirmText[confirmOp].cta}
              </button>
            </div>
          </div>
        )}
      </dialog>
    </li>
  );
}

function MenuItem({ children, onClick, disabled, danger }: { children: React.ReactNode; onClick: () => void; disabled?: boolean; danger?: boolean }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={(e) => {
        (e.currentTarget.closest("details") as HTMLDetailsElement | null)?.removeAttribute("open");
        onClick();
      }}
      className={`block w-full rounded px-3 py-2 text-left text-sm hover:bg-stone-100 disabled:text-stone-300 ${danger ? "text-red-700" : ""}`}
    >
      {children}
    </button>
  );
}
