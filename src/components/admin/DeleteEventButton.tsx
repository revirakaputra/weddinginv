"use client";

import { useActionState, useRef } from "react";
import { deleteEventAction } from "@/app/admin/actions";

export default function DeleteEventButton({ eventId, label }: { eventId: string; label: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [error, submit, pending] = useActionState(deleteEventAction.bind(null, eventId), "");
  return (
    <>
      <button type="button" className="btn btn-sm text-red-700 hover:bg-red-50"
        aria-label={`Delete event: ${label}`} onClick={() => dialog.current?.showModal()}>Delete</button>
      <dialog ref={dialog} aria-label="Delete event" onCancel={e => { if (pending) e.preventDefault(); }}
        className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-2xl bg-white p-5 text-left text-sm text-ink shadow-xl backdrop:bg-black/40">
        <form action={submit} className="space-y-4">
          <h2 className="text-lg font-bold">Delete this event?</h2>
          <p className="break-words font-semibold">{label}</p>
          <p>This permanently deletes the order, its sales record, invitations, RSVPs, chat and uploaded media. Revenue and order counts will change. This does not refund payments. The client account and other events will stay.</p>
          {error && <p role="alert" className="text-red-700">{error}</p>}
          <div className="flex justify-end gap-2">
            <button autoFocus type="button" disabled={pending} className="btn-secondary" onClick={() => dialog.current?.close()}>Cancel</button>
            <button type="submit" disabled={pending} className="btn bg-red-700 text-white hover:bg-red-800">{pending ? "Deleting..." : "Delete event"}</button>
          </div>
        </form>
      </dialog>
    </>
  );
}
