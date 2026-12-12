"use client";

import { useActionState } from "react";
import { resendEmailAction } from "../../actions";
import SubmitButton from "@/components/SubmitButton";

export default function ResendEmailForm({ checkoutId }: { checkoutId: string }) {
  const [state, action] = useActionState(resendEmailAction, null);
  return (
    <form action={action} className="mt-4 space-y-2">
      <input type="hidden" name="checkoutId" value={checkoutId} />
      <SubmitButton className="btn-secondary btn-sm" pendingText="Sending…">Resend access email</SubmitButton>
      {state?.ok && <p role="status" className="text-sm text-olive-700">{state.ok}</p>}
      {state?.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
    </form>
  );
}
