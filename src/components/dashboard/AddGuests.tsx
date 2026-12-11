"use client";

import { useState, useTransition } from "react";
import { addGuestsAction } from "@/app/dashboard/actions";
import { salutation, type Locale } from "@/lib/format";
import type { DashDict } from "@/lib/i18n/dash";
import { useDash, useLocale } from "./Locale";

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
    .filter((r, i) => !(i === 0 && /^(nama|name)/i.test(r.name) && !/^\d+$/.test(r.pax)));
}

function validate(rows: Row[], left: number, t: DashDict) {
  const errs: Record<number, string> = {};
  rows.forEach((r, i) => {
    if (!r.name.trim()) errs[i] = t.add.nameRequired;
    else if (!/^\d+$/.test(r.pax) || +r.pax < 1 || +r.pax > 50) errs[i] = t.add.paxRange;
  });
  const quota = rows.length > left ? t.add.quota(left, rows.length) : null;
  return { errs, quota };
}

export default function AddGuests({ left, empty: noGuests = false, invLocale = "id" }: { left: number; empty?: boolean; invLocale?: Locale }) {
  const t = useDash();
  const dashLocale = useLocale();
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<Row[]>([empty()]);
  const [paste, setPaste] = useState("");
  const [showPaste, setShowPaste] = useState(false);
  const [touched, setTouched] = useState(false);
  const [serverErrs, setServerErrs] = useState<Record<number, string>>({});
  const [msg, setMsg] = useState<{ ok?: string; error?: string } | null>(null);
  const [pending, start] = useTransition();

  const { errs, quota } = validate(rows, left, t);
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
          setMsg({ error: res?.error ?? t.add.failed });
          if (res?.rowErrors) setServerErrs(Object.fromEntries(res.rowErrors.map((e) => [e.index, dashLocale === "en" ? e.en : e.message])));
        }
      } catch {
        setMsg({ error: t.add.offline });
      }
    });
  }

  if (!open) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <button className="btn-primary" onClick={() => { setOpen(true); setMsg(null); }} disabled={left <= 0}>{noGuests ? t.add.addFirst : t.add.add}</button>
        {left <= 0 && <p className="text-sm text-amber-700">{t.add.quotaOut}</p>}
        {msg?.ok && <p role="status" className="text-sm font-medium text-olive-700">{msg.ok}</p>}
      </div>
    );
  }

  return (
    <section className="card space-y-4 p-4" aria-label={t.add.title}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-bold text-ink">{t.add.title}</h2>
        <button type="button" className="btn-secondary btn-sm" onClick={() => setShowPaste((s) => !s)}>{showPaste ? t.add.closePaste : t.add.paste}</button>
      </div>

      {showPaste && (
        <div className="rounded-lg bg-ivory-100 p-3">
          <label htmlFor="paste" className="label">{t.add.pasteLabel}</label>
          <textarea id="paste" rows={5} className="input font-mono text-xs" value={paste} onChange={(e) => setPaste(e.target.value)} placeholder={"Amar Maulana\t2\nKeluarga Pak Budi\t4\nSinta\t1"} />
          <p className="hint">{t.add.pasteHint}</p>
          <button type="button" className="btn-secondary btn-sm mt-2" onClick={applyPaste} disabled={!paste.trim()}>{t.add.pasteApply}</button>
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
                    <label className="sr-only" htmlFor={`name-${i}`}>{t.add.nameRow(i + 1)}</label>
                    <input id={`name-${i}`} className="input" placeholder={t.add.namePh} value={r.name} maxLength={120} onChange={(e) => update(i, { name: e.target.value })} aria-invalid={!!err} />
                  </div>
                  <div>
                    <label className="sr-only" htmlFor={`pax-${i}`}>{t.add.paxRow(i + 1)}</label>
                    <input id={`pax-${i}`} className="input" type="number" min={1} max={50} inputMode="numeric" value={r.pax} onChange={(e) => update(i, { pax: e.target.value })} aria-invalid={!!err} />
                  </div>
                  <p className="text-xs text-stone-500 sm:col-span-2">{r.name.trim() ? t.add.preview(salutation(r.name, Number(r.pax) || 1, null, invLocale), String(Number(r.pax) || "?")) : " "}</p>
                </div>
                <button type="button" aria-label={t.add.removeRow(i + 1)} className="mt-1.5 rounded p-1.5 text-stone-400 hover:bg-stone-100 hover:text-red-600" onClick={() => setRows((rs) => (rs.length === 1 ? [empty()] : rs.filter((_, j) => j !== i)))}>✕</button>
              </div>
              {err && <p className="ml-8 mt-1 text-xs font-medium text-red-700">{err}</p>}
            </li>
          );
        })}
      </ol>
      <button type="button" className="btn-secondary btn-sm" onClick={() => setRows((rs) => [...rs, empty()])}>{t.add.addRow}</button>

      {touched && quota && <p role="alert" className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">{quota}</p>}
      {msg?.error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{msg.error}</p>}
      {msg?.ok && <p role="status" className="rounded-lg bg-olive-50 px-3 py-2 text-sm text-olive-700">{msg.ok}</p>}

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn-primary" onClick={submit} disabled={pending}>{pending ? t.add.saving : t.add.saveN(rows.length)}</button>
        <button type="button" className="btn-secondary" onClick={() => { setOpen(false); setRows([empty()]); setTouched(false); }}>{t.add.close}</button>
        <span className="text-xs text-stone-500">{t.add.leftLabel(left)}</span>
      </div>
    </section>
  );
}
