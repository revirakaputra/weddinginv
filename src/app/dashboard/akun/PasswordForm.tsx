"use client";
import { useActionState } from "react";
import Link from "next/link";
import { setPasswordAction } from "@/app/masuk/actions";
import SubmitButton from "@/components/SubmitButton";

export default function PasswordForm() {
  const [state, action] = useActionState(setPasswordAction, null);
  return (
    <form action={action} className="mt-4 space-y-4">
      <div>
        <label htmlFor="password" className="label">Kata sandi baru</label>
        <input id="password" name="password" type="password" minLength={8} required autoComplete="new-password" className="input" />
        <p className="hint">Minimal 8 karakter.</p>
      </div>
      <div>
        <label htmlFor="password2" className="label">Ulangi kata sandi</label>
        <input id="password2" name="password2" type="password" minLength={8} required autoComplete="new-password" className="input" />
      </div>
      {state?.error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
      {state?.ok && <p role="status" className="rounded-lg bg-olive-50 px-3 py-2 text-sm text-olive-700">{state.ok} <Link href="/dashboard" className="font-semibold underline">Lanjut isi acara →</Link></p>}
      <SubmitButton pendingText="Menyimpan…">Simpan kata sandi</SubmitButton>
    </form>
  );
}
