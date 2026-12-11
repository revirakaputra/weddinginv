"use client";

import { startTransition, useActionState } from "react";

/**
 * Seperti useActionState, tetapi formulir dikirim lewat onSubmit sehingga React tidak
 * me-reset isian setelah aksi selesai (isian tetap terlihat saat gagal maupun berhasil).
 */
export function useStableAction<S>(fn: (state: Awaited<S>, fd: FormData) => S | Promise<S>, initial: Awaited<S>) {
  const [state, dispatch, pending] = useActionState<S, FormData>(fn, initial);
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (pending) return;
    const fd = new FormData(e.currentTarget);
    startTransition(() => dispatch(fd));
  };
  return { state, pending, onSubmit };
}
