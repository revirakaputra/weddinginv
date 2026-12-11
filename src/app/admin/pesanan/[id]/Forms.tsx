"use client";

import { useStableAction } from "@/components/useStableAction";
import { useActionState, useState } from "react";
import { newAccessLinkAction, updateOrderAction } from "../../actions";
import SubmitButton from "@/components/SubmitButton";
import CopyButton from "@/components/CopyButton";

export function OrderConfigForm(p: { eventId: string; packages: { code: string; name: string }[]; pkg: string; quota: number; used: number; activeUntil: string; payment: string }) {
  const { state, pending, onSubmit } = useStableAction(updateOrderAction, null);
  const [v, setV] = useState({ package: p.pkg, quota: String(p.quota), activeUntil: p.activeUntil, payment: p.payment });
  const bind = (k: keyof typeof v) => ({ name: k, value: v[k], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setV({ ...v, [k]: e.target.value }) });
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <input type="hidden" name="eventId" value={p.eventId} />
      <div>
        <label htmlFor="package" className="label">Paket</label>
        <select id="package" {...bind("package")} className="input">
          {p.packages.map((x) => <option key={x.code} value={x.code}>{x.name}</option>)}
        </select>
        <p className="hint">Jika diubah ke Klasik, halaman tamu langsung memakai desain Klasik dan unggah foto ditolak server.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="quota" className="label">Kuota link</label>
          <input id="quota" {...bind("quota")} type="number" min={1} max={1000} required className="input" />
          <p className="hint">Sudah terpakai {p.used} link. Kuota tidak bisa di bawah angka ini.</p>
        </div>
        <div>
          <label htmlFor="activeUntil" className="label">Aktif sampai</label>
          <input id="activeUntil" {...bind("activeUntil")} type="date" required className="input" />
        </div>
      </div>
      <div>
        <label htmlFor="payment" className="label">Status pembayaran</label>
        <select id="payment" {...bind("payment")} className="input">
          <option value="belum">Belum bayar</option>
          <option value="lunas">Lunas</option>
        </select>
      </div>
      {state?.error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
      {state?.ok && <p role="status" className="rounded-lg bg-olive-50 px-3 py-2 text-sm text-olive-700">{state.ok}</p>}
      <SubmitButton pending={pending} pendingText="Menyimpan…">Simpan perubahan</SubmitButton>
    </form>
  );
}

export function AccessLinkForm({ eventId }: { eventId: string }) {
  const [state, action] = useActionState(newAccessLinkAction, null);
  return (
    <form action={action} className="mt-3 space-y-2">
      <input type="hidden" name="eventId" value={eventId} />
      <SubmitButton className="btn-secondary btn-sm" pendingText="Membuat…">Buat link akses baru</SubmitButton>
      <p className="hint">Untuk login pertama atau jika client lupa kata sandi. Kirim sendiri ke client.</p>
      {state?.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
      {state?.url && (
        <div role="status" className="rounded-lg bg-olive-50 p-3">
          <p className="text-xs text-olive-800">{state.ok}</p>
          <div className="mt-2 flex gap-2">
            <input readOnly value={state.url} className="input font-mono text-xs" aria-label="Link akses" onFocus={(e) => e.currentTarget.select()} />
            <CopyButton text={state.url} />
          </div>
        </div>
      )}
    </form>
  );
}
