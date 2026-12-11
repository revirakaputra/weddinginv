"use client";

import { useFormStatus } from "react-dom";

/** Tombol submit yang otomatis nonaktif saat formulir diproses (mencegah klik ganda). */
export default function SubmitButton({
  children,
  pendingText,
  className = "btn-primary",
  pending: pendingProp,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { pendingText?: string; pending?: boolean }) {
  const status = useFormStatus();
  const pending = pendingProp ?? status.pending;
  return (
    <button type="submit" disabled={pending || rest.disabled} aria-disabled={pending} className={className} {...rest}>
      {pending ? (pendingText ?? "Memproses…") : children}
    </button>
  );
}
