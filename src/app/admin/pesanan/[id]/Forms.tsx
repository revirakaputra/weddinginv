"use client";

import { useStableAction } from "@/components/useStableAction";
import { useActionState, useState } from "react";
import { newAccessLinkAction, updateOrderAction } from "../../actions";
import SubmitButton from "@/components/SubmitButton";
import CopyButton from "@/components/CopyButton";

export function OrderConfigForm(p: { eventId: string; packages: { code: string; name: string }[]; themes: { code: string; name: string }[]; theme: string; pkg: string; quota: number; used: number; activeUntil: string }) {
  const { state, pending, onSubmit } = useStableAction(updateOrderAction, null);
  const [v, setV] = useState({ package: p.pkg, theme: p.theme, quota: String(p.quota), activeUntil: p.activeUntil });
  const bind = (k: keyof typeof v) => ({ name: k, value: v[k], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setV({ ...v, [k]: e.target.value }) });
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <input type="hidden" name="eventId" value={p.eventId} />
      <div>
        <label htmlFor="package" className="label">Package</label>
        <select id="package" {...bind("package")} className="input">
          {p.packages.map((x) => <option key={x.code} value={x.code}>{x.name}</option>)}
        </select>
        <p className="hint">If changed to Classic, guest pages switch to the Classic design immediately and photo uploads are rejected.</p>
      </div>
      <div>
        <label htmlFor="theme" className="label">Invitation theme</label>
        <select id="theme" {...bind("theme")} className="input">
          {p.themes.map((x) => <option key={x.code} value={x.code}>{x.name}</option>)}
        </select>
        <p className="hint">Only you can change this. The client sees only this theme, and guests see the change right away.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="quota" className="label">Link quota</label>
          <input id="quota" {...bind("quota")} type="number" min={1} max={1000} required className="input" />
          <p className="hint">{p.used} link(s) already used. The quota cannot go below this number.</p>
        </div>
        <div>
          <label htmlFor="activeUntil" className="label">Active until</label>
          <input id="activeUntil" {...bind("activeUntil")} type="date" required className="input" />
        </div>
      </div>
      {state?.error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
      {state?.ok && <p role="status" className="rounded-lg bg-olive-50 px-3 py-2 text-sm text-olive-700">{state.ok}</p>}
      <SubmitButton pending={pending} pendingText="Saving…">Save changes</SubmitButton>
    </form>
  );
}

export function AccessLinkForm({ eventId }: { eventId: string }) {
  const [state, action] = useActionState(newAccessLinkAction, null);
  return (
    <form action={action} className="mt-3 space-y-2">
      <input type="hidden" name="eventId" value={eventId} />
      <SubmitButton className="btn-secondary btn-sm" pendingText="Creating…">Create new access link</SubmitButton>
      <p className="hint">For the first sign-in or if the client forgot their password. Send it to the client yourself.</p>
      {state?.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
      {state?.url && (
        <div role="status" className="rounded-lg bg-olive-50 p-3">
          <p className="text-xs text-olive-800">{state.ok}</p>
          <div className="mt-2 flex gap-2">
            <input readOnly value={state.url} className="input font-mono text-xs" aria-label="Access link" onFocus={(e) => e.currentTarget.select()} />
            <CopyButton text={state.url} />
          </div>
        </div>
      )}
    </form>
  );
}
