"use client";

import { useActionState } from "react";
import { saveDiscountAction, savePromoAction } from "../actions";
import SubmitButton from "@/components/SubmitButton";
import type { Promo } from "@/lib/store";

function Msg({ s }: { s: { ok?: string; error?: string } | null }) {
  if (!s) return null;
  return s.error ? <p role="alert" className="text-sm text-red-700">{s.error}</p> : <p role="status" className="text-sm text-olive-700">{s.ok}</p>;
}

export function PromoForm({ promo }: { promo: Promo }) {
  const [state, action] = useActionState(savePromoAction, null);
  const pair = (name: string, label: string, v: { id: string; en: string }, area = false) => (
    <div className="grid gap-3 sm:grid-cols-2">
      {(["id", "en"] as const).map((l) => (
        <div key={l}>
          <label htmlFor={`${name}_${l}`} className="label">{label} ({l === "id" ? "Indonesian" : "English"})</label>
          {area
            ? <textarea id={`${name}_${l}`} name={`${name}_${l}`} defaultValue={v[l]} rows={3} maxLength={300} className="input" />
            : <input id={`${name}_${l}`} name={`${name}_${l}`} defaultValue={v[l]} maxLength={80} className="input" />}
        </div>
      ))}
    </div>
  );
  return (
    <form action={action} className="space-y-4">
      <label className="flex items-center gap-2 text-sm font-medium">
        <input type="checkbox" name="enabled" defaultChecked={promo.enabled} className="h-4 w-4" /> Show pop-up on the store
      </label>
      {pair("title", "Headline", promo.title)}
      {pair("body", "Message", promo.body, true)}
      {pair("cta", "Button text", promo.cta)}
      <div className="max-w-xs">
        <label htmlFor="pcode" className="label">Discount code to show (optional)</label>
        <input id="pcode" name="code" defaultValue={promo.code} className="input font-mono uppercase" />
        <p className="hint">Create the code below first. Buy buttons then pre-fill it at checkout.</p>
      </div>
      <Msg s={state} />
      <SubmitButton pendingText="Saving…">Save pop-up</SubmitButton>
    </form>
  );
}

export function DiscountForm() {
  const [state, action] = useActionState(saveDiscountAction, null);
  return (
    <form action={action} className="grid items-end gap-3 sm:grid-cols-[1fr_7rem_7rem_10rem_auto]">
      <div>
        <label htmlFor="dcode" className="label">Code</label>
        <input id="dcode" name="code" required placeholder="DISKON60" className="input font-mono uppercase" />
      </div>
      <div>
        <label htmlFor="percent" className="label">% off</label>
        <input id="percent" name="percent" type="number" min={1} max={100} required className="input" />
      </div>
      <div>
        <label htmlFor="maxUses" className="label">Max uses</label>
        <input id="maxUses" name="maxUses" type="number" min={1} placeholder="∞" className="input" />
      </div>
      <div>
        <label htmlFor="expiresOn" className="label">Valid until</label>
        <input id="expiresOn" name="expiresOn" type="date" className="input" />
      </div>
      <SubmitButton pendingText="Saving…">Save code</SubmitButton>
      <div className="sm:col-span-5"><Msg s={state} /></div>
    </form>
  );
}
