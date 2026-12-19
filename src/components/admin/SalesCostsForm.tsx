"use client";

import { useActionState } from "react";
import { saveSalesCostsAction } from "@/app/admin/analytics-actions";

const fields = [
  ["refunds", "Refunds (Rp)"],
  ["fees", "Other payment fees (Rp)"],
  ["operations", "Operating costs (Rp)"],
] as const;

export default function SalesCostsForm({ month, costs }: {
  month: string; costs: Record<(typeof fields)[number][0], number | null>;
}) {
  const [state, submit, pending] = useActionState(saveSalesCostsAction, {});
  return (
    <form action={submit} className="space-y-3 border-t border-stone-200 pt-4">
      <input type="hidden" name="month" value={month} />
      <p className="text-xs text-stone-600">Exclude fees already recorded on manual orders. Enter 0 when there was no cost. A blank field means the amount is unknown.</p>
      <div className="grid gap-3 sm:grid-cols-3">
        {fields.map(([field, label]) => (
          <label key={field} className="text-xs font-medium text-stone-600">
            {label}
            <input name={field} defaultValue={costs[field] ?? ""} type="text" inputMode="numeric"
              pattern="[0-9]{1,12}" maxLength={12} className="input mt-1" />
          </label>
        ))}
      </div>
      <div className="flex items-center gap-3">
        <button type="submit" className="btn-secondary btn-sm" disabled={pending}>{pending ? "Saving…" : "Save costs"}</button>
        {state.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
        {state.saved && <p role="status" className="text-sm text-olive-700">Costs saved</p>}
      </div>
    </form>
  );
}
