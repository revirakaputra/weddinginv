"use client";

import { useState, useTransition } from "react";
import { addGuestsAction } from "@/app/dashboard/actions";
import { salutation } from "@/lib/format";

type Row = { name: string; pax: string };
const empty = (): Row => ({ name: "", pax: "1" });

/** Parse tempelan Excel/Sheets: kolom 1 nama, kolom 2 jumlah orang (tab, titik koma, atau koma). */
export function parsePaste(text: string): Row[] {
  return text
    .split(/\r?\n/)
    .filter((l) => l.trim())
    .map((line) => {
      const parts = line.includes("\t") ? line.split("\t") : line.split(/[;,](?=[^;,]*$)/);
      const name = (parts[0] ?? "").trim();
      const pax = (parts[1] ?? "1").trim() || "1";
      return { name, pax };
    })
    .filter((r, i) => !(i === 0 && /^nama/i.test(r.name) && !/^\d+$/.test(r.pax)));
}

function validate(rows: Row[], left: number) {
  const errs: Record<number, string> = {};
  rows.forEach((r, i) => {
    if (!r.name.trim()) errs[i] = "Nama wajib diisi.";
    else if (!/^\d+$/.test(r.pax) || +r.pax < 1 || +r.pax > 50) errs[i] = "Jumlah orang harus 1–50.";
  });
  const quota = rows.length > left ? `Sisa kuota ${left} link, tetapi ada ${rows.length} baris. Hapus ${rows.length - left} baris atau minta tambahan kuota ke penjual.` : null;
  return { errs, quota };
}

export default function AddGuests({ left, empty: noGuests = false }: { left: number; empty?: boolean }) {
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<Row[]>([empty()]);
  const [paste, setPaste] = useState("");
  const [showPaste, setShowPaste] = useState(false);
  const [touched, setTouched] = useState(false);
  const [serverErrs, setServerErrs] = useState<Record<number, string>>({});
  const [msg, setMsg] = useState<{ ok?: string; error?: string } | null>(null);
  const [pending, start] = useTransition();

  const { errs, quota } = validate(rows, left);
  const allErrs = { ...errs, ...serverErrs };
  const hasErr = Object.keys(errs).length > 0 || !!quota;

  function update(i: number, patch: Partial<Row>) {
    setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));
    setServerErrs({});
  }

  function applyPaste() {
    const parsed = parsePaste(paste);
    if (!parsed.length) return;
    setRows((rs) => [...rs.filter((r) => r.name.trim()), ...parsed]);
    setPaste("");
    setShowPaste(false);
    setTouched(true);
  }

  function submit() {
    setTouched(true);
    setMsg(null);
    if (hasErr || pending) return;
    start(async () => {
      try {
        const res = await addGuestsAction(rows.map((r) => ({ name: r.name, pax: Number(r.pax) })));
        if (res?.ok) {
          setMsg({ ok: res.ok });
          setRows([empty()]);
          setTouched(false);
        } else {
          setMsg({ error: res?.error ?? "Gagal menyimpan." });
          if (res?.rowErrors) setServerErrs(Object.fromEntries(res.rowErrors.map((e) => [e.index, e.message])));
        }
      } catch {
        setMsg({ error: "Koneksi bermasalah. Tidak ada tamu yang ditambahkan, isian Anda masih tersimpan di formulir." });
      }
    });
  }

  if (!open) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <button className="btn-primary" onClick={() => { setOpen(true); setMsg(null); }} disabled={left <= 0}>{noGuests ? "+ Tambah tamu pertama" : "+ Tambah tamu"}</button>
        {left <= 0 && <p className="text-sm text-amber-700">Kuota link habis. Minta penjual menambah kuota.</p>}
        {msg?.ok && <p role="status" className="text-sm font-medium text-olive-700">{msg.ok}</p>}
      </div>
    );
  }

  return (
    <section className="card space-y-4 p-4" aria-label="Tambah tamu">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-bold text-ink">Tambah tamu</h2>
        <button type="button" className="btn-secondary btn-sm" onClick={() => setShowPaste((s) => !s)}>{showPaste ? "Tutup tempel" : "Tempel dari Excel"}</button>
      </div>

      {showPaste && (
        <div className="rounded-lg bg-ivory-100 p-3">
          <label htmlFor="paste" className="label">Tempel dua kolom: nama penerima dan jumlah orang</label>
          <textarea id="paste" rows={5} className="input font-mono text-xs" value={paste} onChange={(e) => setPaste(e.target.value)} placeholder={"Amar Maulana\t2\nKeluarga Pak Budi\t4\nSinta\t1"} />
          <p className="hint">Salin langsung dari Excel/Google Sheets. Pemisah tab, koma, atau titik koma juga bisa.</p>
          <button type="button" className="btn-secondary btn-sm mt-2" onClick={applyPaste} disabled={!paste.trim()}>Masukkan ke daftar</button>
        </div>
      )}

      <ol className="space-y-2">
        {rows.map((r, i) => {
          const err = touched ? allErrs[i] : serverErrs[i];
          return (
            <li key={i} className={`rounded-lg border p-2 ${err ? "border-red-300 bg-red-50/50" : "border-stone-200"}`}>
              <div className="flex items-start gap-2">
                <span className="mt-2.5 w-6 shrink-0 text-right text-xs text-stone-400">{i + 1}.</span>
                <div className="grid flex-1 gap-2 sm:grid-cols-[1fr_7rem]">
                  <div>
                    <label className="sr-only" htmlFor={`name-${i}`}>Nama penerima baris {i + 1}</label>
                    <input id={`name-${i}`} className="input" placeholder="Nama penerima" value={r.name} maxLength={120} onChange={(e) => update(i, { name: e.target.value })} aria-invalid={!!err} />
                  </div>
                  <div>
                    <label className="sr-only" htmlFor={`pax-${i}`}>Jumlah orang baris {i + 1}</label>
                    <input id={`pax-${i}`} className="input" type="number" min={1} max={50} inputMode="numeric" value={r.pax} onChange={(e) => update(i, { pax: e.target.value })} aria-invalid={!!err} />
                  </div>
                  <p className="text-xs text-stone-500 sm:col-span-2">{r.name.trim() ? `Sapaan: ${salutation(r.name, Number(r.pax) || 1)} · ${Number(r.pax) || "?"} orang` : " "}</p>
                </div>
                <button type="button" aria-label={`Hapus baris ${i + 1}`} className="mt-1.5 rounded p-1.5 text-stone-400 hover:bg-stone-100 hover:text-red-600" onClick={() => setRows((rs) => (rs.length === 1 ? [empty()] : rs.filter((_, j) => j !== i)))}>✕</button>
              </div>
              {err && <p className="ml-8 mt-1 text-xs font-medium text-red-700">{err}</p>}
            </li>
          );
        })}
      </ol>
      <button type="button" className="btn-secondary btn-sm" onClick={() => setRows((rs) => [...rs, empty()])}>+ Baris</button>

      {touched && quota && <p role="alert" className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">{quota}</p>}
      {msg?.error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{msg.error}</p>}
      {msg?.ok && <p role="status" className="rounded-lg bg-olive-50 px-3 py-2 text-sm text-olive-700">{msg.ok}</p>}

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn-primary" onClick={submit} disabled={pending}>{pending ? "Menyimpan…" : `Simpan ${rows.length} tamu`}</button>
        <button type="button" className="btn-secondary" onClick={() => { setOpen(false); setRows([empty()]); setTouched(false); }}>Tutup</button>
        <span className="text-xs text-stone-500">Sisa kuota: {left} link</span>
      </div>
    </section>
  );
}
