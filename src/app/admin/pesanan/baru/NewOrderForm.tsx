"use client";

import { useStableAction } from "@/components/useStableAction";
import { manualChannels } from "@/lib/salesChannels";
import { useState } from "react";
import Link from "next/link";
import { createOrderAction } from "../../actions";
import SubmitButton from "@/components/SubmitButton";
import CopyButton from "@/components/CopyButton";
import { addDays, formatRupiah, formatTanggal } from "@/lib/format";

type Pkg = { code: string; name: string; description: string; price: number; quota: number; days: number };
type ThemeOption = { code: string; name: string };

export default function NewOrderForm({ packages, themes, idem }: { packages: Pkg[]; themes: ThemeOption[]; idem: string }) {
  const { state, pending, onSubmit } = useStableAction(createOrderAction, null);
  const v = state && "values" in state ? state.values ?? {} : {};
  const [pkg, setPkg] = useState(v.package ?? "potret");
  const [eventDate, setEventDate] = useState(v.eventDate ?? "");
  const [activeUntil, setActiveUntil] = useState(v.activeUntil ?? "");
  const [couple, setCouple] = useState("");
  const [email, setEmail] = useState("");
  const [theme, setTheme] = useState(v.theme ?? "klasik");
  const [quota, setQuota] = useState(String(packages.find((p) => p.code === "potret")?.quota ?? 10));
  const selected = packages.find((p) => p.code === pkg) ?? packages[0];
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(new Date());
  const autoUntil = eventDate ? addDays(eventDate, selected.days) : "";

  if (state && "ok" in state) {
    return (
      <div className="card mt-6 space-y-4 p-6" role="status">
        <p className="text-lg font-bold text-olive-700">{state.duplicate ? "This order was already saved earlier." : "Order saved."}</p>
        <p className="text-sm text-stone-700">
          Client account: <strong>{state.email}</strong> {state.newUser ? "(new account created)" : "(linked to existing account)"}
        </p>
        {state.accessUrl ? (
          <div className="rounded-lg border border-olive-200 bg-olive-50 p-4">
            <p className="text-sm font-semibold text-olive-800">Give the client access</p>
            <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-stone-700">
              <li>Copy the access link below (single-use, valid for 7 days).</li>
              <li>Send it to the client via your own WhatsApp/email.</li>
              <li>The client opens the link, taps “Masuk ke dashboard” (Go to dashboard), then creates a password.</li>
            </ol>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <input readOnly value={state.accessUrl} className="input font-mono text-xs" aria-label="Client access link" onFocus={(e) => e.currentTarget.select()} />
              <CopyButton text={state.accessUrl} />
            </div>
            <p className="hint">This link is shown only now. You can create a new link anytime from the order details.</p>
          </div>
        ) : (
          <p className="text-sm text-stone-700">The client already has a password and can sign in at <code>/masuk</code>. Create a new access link from the order details if needed.</p>
        )}
        <div className="flex flex-wrap gap-2">
          <Link href={`/admin/pesanan/${state.eventId}`} className="btn-primary">Open order details</Link>
          <button type="button" className="btn-secondary" onClick={() => window.location.assign("/admin/pesanan/baru")}>Create another order</button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="card mt-6 space-y-6 p-6">
      <input type="hidden" name="idem" value={idem} />
      <fieldset className="space-y-4">
        <legend className="text-sm font-bold uppercase tracking-wide text-olive-700">1. Couple &amp; client account</legend>
        <div>
          <label htmlFor="couple" className="label">Couple names</label>
          <input id="couple" name="couple" required value={couple} onChange={(e) => setCouple(e.target.value)} placeholder="Rani & Arga" className="input" />
          <p className="hint">Use “&amp;” between the two names.</p>
        </div>
        <div>
          <label htmlFor="email" className="label">Client email</label>
          <input id="email" name="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="rani.arga@contoh.id" className="input" />
          <p className="hint">If the email is already registered as a client, the order is linked to that account.</p>
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-3 text-sm font-bold uppercase tracking-wide text-olive-700">2. Package</legend>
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

      <fieldset>
        <legend className="mb-3 text-sm font-bold uppercase tracking-wide text-olive-700">3. Invitation theme</legend>
        <label htmlFor="theme" className="label">Theme the client bought</label>
        <select id="theme" name="theme" value={theme} onChange={(e) => setTheme(e.target.value)} className="input">
          {themes.map((t) => <option key={t.code} value={t.code}>{t.name}</option>)}
        </select>
        <p className="hint">The client sees only this theme and cannot change it. You can change it later on the order page.</p>
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-3 text-sm font-bold uppercase tracking-wide text-olive-700">4. Payment received</legend>
        <label className="label">Sales channel
          <select name="channel" required defaultValue={v.channel ?? ""} className="input mt-1">
            <option value="" disabled>Choose payment source</option>
            {manualChannels.map(name => <option key={name}>{name}</option>)}
          </select>
        </label>
        <label className="label">Payment date (WIB)
          <input type="date" name="paidDate" required max={today} defaultValue={v.paidDate ?? today} className="input mt-1" />
        </label>
        <label className="label">Sale amount (Rp)
          <input name="amount" required inputMode="numeric" pattern="[0-9]{1,12}" defaultValue={v.amount} placeholder="159000" className="input mt-1" />
        </label>
        <label className="label">Platform fee (Rp)
          <input name="platformFee" required inputMode="numeric" pattern="[0-9]{1,12}" defaultValue={v.platformFee ?? "0"} className="input mt-1" />
        </label>
        <p className="hint sm:col-span-2">Enter the amount after discounts, before fees. Website payments are recorded automatically.</p>
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-3">
        <legend className="mb-3 text-sm font-bold uppercase tracking-wide text-olive-700 sm:col-span-3">5. Quota &amp; active period</legend>
        <div>
          <label htmlFor="quota" className="label">Link quota</label>
          <input id="quota" name="quota" type="number" min={1} max={1000} required value={quota} onChange={(e) => setQuota(e.target.value)} className="input" />
          <p className="hint">1 link = 1 recipient (may cover several people).</p>
        </div>
        <div>
          <label htmlFor="eventDate" className="label">Event date</label>
          <input id="eventDate" name="eventDate" type="date" value={eventDate} onChange={(e) => setEventDate(e.target.value)} className="input" />
          <p className="hint">Optional; the client can change it.</p>
        </div>
        <div>
          <label htmlFor="activeUntil" className="label">Active until</label>
          <input id="activeUntil" name="activeUntil" type="date" value={activeUntil} onChange={(e) => setActiveUntil(e.target.value)} className="input" />
          <p className="hint">{autoUntil && !activeUntil ? `Automatic: ${formatTanggal(autoUntil, false, "en")} (${selected.days} days after the event)` : "Leave empty for 30 days after the event automatically."}</p>
        </div>
      </fieldset>

      {state && "error" in state && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
      <div className="flex justify-end gap-2">
        <Link href="/admin" className="btn-secondary">Cancel</Link>
        <SubmitButton pending={pending} pendingText="Saving order…">Save order</SubmitButton>
      </div>
    </form>
  );
}
