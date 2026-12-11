"use client";
import { useActionState } from "react";
import { setPasswordAction } from "@/app/masuk/actions";
import SubmitButton from "@/components/SubmitButton";
import { useDash } from "@/components/dashboard/Locale";

// Setelah kata sandi tersimpan, server langsung mengarahkan ke dashboard.
export default function PasswordForm() {
  const [state, action] = useActionState(setPasswordAction, null);
  const t = useDash();
  return (
    <form action={action} className="mt-4 space-y-4">
      <div>
        <label htmlFor="password" className="label">{t.account.newPw}</label>
        <input id="password" name="password" type="password" minLength={8} required autoComplete="new-password" className="input" />
        <p className="hint">{t.account.min}</p>
      </div>
      <div>
        <label htmlFor="password2" className="label">{t.account.repeat}</label>
        <input id="password2" name="password2" type="password" minLength={8} required autoComplete="new-password" className="input" />
      </div>
      {state?.error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
      <SubmitButton pendingText={t.account.saving}>{t.account.save}</SubmitButton>
    </form>
  );
}
