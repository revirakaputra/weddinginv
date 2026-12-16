"use client";

import { useActionState } from "react";
import { resendEmailAction } from "../../actions";
import SubmitButton from "@/components/SubmitButton";

export default function ResendEmailForm({ checkoutId }: { checkoutId: string }) {
  const [state, action, pending] = useActionState(resendEmailAction, null);
  return (
    <form action={action} className="mt-4 space-y-2">
      <input type="hidden" name="checkoutId" value={checkoutId} />
      <div className="flex flex-wrap gap-2">
        <SubmitButton className="btn-secondary btn-sm" pending={pending} pendingText="Sending…">Resend access email</SubmitButton>
        <SubmitButton
          className="btn-secondary btn-sm"
          name="reset"
          value="1"
          pending={pending}
          pendingText="Resetting…"
          onClick={(e) => {
            if (!confirm("Reset this client's password and sign them out everywhere? They will get a new email to create a password.")) e.preventDefault();
          }}
        >
          Reset password &amp; resend
        </SubmitButton>
      </div>
      <p className="hint">Reset when the client forgot their password: the old password stops working and the email contains a new &quot;create password&quot; link.</p>
      {state?.ok && <p role="status" className="text-sm text-olive-700">{state.ok}</p>}
      {state?.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
    </form>
  );
}
