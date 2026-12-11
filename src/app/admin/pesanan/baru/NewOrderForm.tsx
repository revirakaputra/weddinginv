"use client";

import { useStableAction } from "@/components/useStableAction";
import { useState } from "react";
import Link from "next/link";
import { createOrderAction } from "../../actions";
import SubmitButton from "@/components/SubmitButton";
import CopyButton from "@/components/CopyButton";
import { addDays, formatRupiah, formatTanggal } from "@/lib/format";

type Pkg = { code: string; name: string; description: string; price: number; quota: number; days: number };

export default function NewOrderForm({ packages, idem }: { packages: Pkg[]; idem: string }) {
  const { state, pending, onSubmit } = useStableAction(createOrderAction, null);
  const v = state && "values" in state ? state.values ?? {} : {};
  const [pkg, setPkg] = useState(v.package ?? "potret");
  const [eventDate, setEventDate] = useState(v.eventDate ?? "");
  const [activeUntil, setActiveUntil] = useState(v.activeUntil ?? "");
  const [couple, setCouple] = useState("");
  const [email, setEmail] = useState("");
  const [quota, setQuota] = useState(String(packages.find((p) => p.code === "potret")?.quota ?? 10));
  const selected = packages.find((p) => p.code === pkg) ?? packages[0];
  const autoUntil = eventDate ? addDays(eventDate, selected.days) : "";

  if (state && "ok" in state) {
    return (
      <div className="card mt-6 space-y-4 p-6" role="status">
        <p className="text-lg font-bold text-olive-700">{state.duplicate ? "Pesanan ini sudah tersimpan sebelumnya." : "Pesanan tersimpan."}</p>
        <p className="text-sm text-stone-700">
          Akun client: <strong>{state.email}</strong> {state.newUser ? "(akun baru dibuat)" : "(akun yang sudah ada dihubungkan)"}
        </p>
        {state.accessUrl ? (
          <div className="rounded-lg border border-olive-200 bg-olive-50 p-4">
            <p className="text-sm font-semibold text-olive-800">Berikan akses kepada client</p>
            <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-stone-700">
              <li>Salin link akses di bawah (sekali pakai, berlaku 7 hari).</li>
              <li>Kirim ke client lewat WhatsApp/email Anda sendiri.</li>
              <li>Client membuka link, menekan “Masuk ke dashboard”, lalu membuat kata sandi.</li>
            </ol>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <input readOnly value={state.accessUrl} className="input font-mono text-xs" aria-label="Link akses client" onFocus={(e) => e.currentTarget.select()} />
              <CopyButton text={state.accessUrl} />
            </div>
            <p className="hint">Link ini hanya ditampilkan sekarang. Anda dapat membuat link baru kapan saja dari detail pesanan.</p>
          </div>
        ) : (
          <p className="text-sm text-stone-700">Client sudah memiliki kata sandi dan dapat masuk di <code>/masuk</code>. Buat link akses baru dari detail pesanan bila diperlukan.</p>
        )}
        <div className="flex flex-wrap gap-2">
          <Link href={`/admin/pesanan/${state.eventId}`} className="btn-primary">Buka detail pesanan</Link>
          <button type="button" className="btn-secondary" onClick={() => window.location.assign("/admin/pesanan/baru")}>Buat pesanan lain</button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="card mt-6 space-y-6 p-6">
      <input type="hidden" name="idem" value={idem} />
      <fieldset className="space-y-4">
        <legend className="text-sm font-bold uppercase tracking-wide text-olive-700">1. Pasangan &amp; akun client</legend>
        <div>
          <label htmlFor="couple" className="label">Nama pasangan</label>
          <input id="couple" name="couple" required value={couple} onChange={(e) => setCouple(e.target.value)} placeholder="Rani & Arga" className="input" />
          <p className="hint">Gunakan tanda “&amp;” di antara dua nama.</p>
        </div>
        <div>
          <label htmlFor="email" className="label">Email client</label>
          <input id="email" name="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="rani.arga@contoh.id" className="input" />
          <p className="hint">Jika email sudah terdaftar sebagai client, pesanan dihubungkan ke akun tersebut.</p>
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-3 text-sm font-bold uppercase tracking-wide text-olive-700">2. Paket</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {packages.map((p) => (
            <label key={p.code} className={`cursor-pointer rounded-xl border-2 p-4 ${pkg === p.code ? "border-olive-500 bg-olive-50" : "border-stone-200 bg-white"}`}>
              <input type="radio" name="package" value={p.code} checked={pkg === p.code} onChange={() => setPkg(p.code)} className="sr-only" />
              <span className="flex items-center justify-between font-semibold">{p.name}<span className="text-olive-700">{formatRupiah(p.price)}</span></span>
              <span className="mt-1 block text-xs text-stone-600">{p.description}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-3">
        <legend className="mb-3 text-sm font-bold uppercase tracking-wide text-olive-700 sm:col-span-3">3. Kuota &amp; masa aktif</legend>
        <div>
          <label htmlFor="quota" className="label">Kuota link</label>
          <input id="quota" name="quota" type="number" min={1} max={1000} required value={quota} onChange={(e) => setQuota(e.target.value)} className="input" />
          <p className="hint">1 link = 1 penerima (boleh untuk beberapa orang).</p>
        </div>
        <div>
          <label htmlFor="eventDate" className="label">Tanggal acara</label>
          <input id="eventDate" name="eventDate" type="date" value={eventDate} onChange={(e) => setEventDate(e.target.value)} className="input" />
          <p className="hint">Opsional, client dapat mengubahnya.</p>
        </div>
        <div>
          <label htmlFor="activeUntil" className="label">Aktif sampai</label>
          <input id="activeUntil" name="activeUntil" type="date" value={activeUntil} onChange={(e) => setActiveUntil(e.target.value)} className="input" />
          <p className="hint">{autoUntil && !activeUntil ? `Otomatis: ${formatTanggal(autoUntil, false)} (${selected.days} hari setelah acara)` : "Kosongkan untuk otomatis 30 hari setelah acara."}</p>
        </div>
      </fieldset>

      {state && "error" in state && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
      <div className="flex justify-end gap-2">
        <Link href="/admin" className="btn-secondary">Batal</Link>
        <SubmitButton pending={pending} pendingText="Menyimpan pesanan…">Simpan pesanan</SubmitButton>
      </div>
    </form>
  );
}
