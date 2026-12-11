"use client";

import { useStableAction } from "@/components/useStableAction";
import { updatePackageAction } from "../actions";
import SubmitButton from "@/components/SubmitButton";

export default function PackageForm({ code, price, quota }: { code: string; price: number; quota: number }) {
  const { state, pending, onSubmit } = useStableAction(updatePackageAction, null);
  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <input type="hidden" name="code" value={code} />
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor={`price-${code}`}>Harga (Rp)</label>
          <input id={`price-${code}`} name="price" type="number" min={0} step={1000} defaultValue={price} className="input" />
        </div>
        <div>
          <label className="label" htmlFor={`quota-${code}`}>Kuota default</label>
          <input id={`quota-${code}`} name="quota" type="number" min={1} defaultValue={quota} className="input" />
        </div>
      </div>
      {state?.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
      {state?.ok && <p role="status" className="text-sm text-olive-700">{state.ok}</p>}
      <SubmitButton className="btn-secondary" pending={pending} pendingText="Menyimpan…">Simpan</SubmitButton>
    </form>
  );
}
