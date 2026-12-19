"use client";

import { useEffect, useRef, useState } from "react";
import Icon from "@/components/store/Icon";
import ChatBox, { type Labels } from "./ChatBox";

type Summary = { id: string | null; body: string; total: number };

export default function BuyerChat({ eventId, english, labels, hint }: {
  eventId: string; english: boolean; labels: Labels; hint: string;
}) {
  const [open, setOpen] = useState(false);
  const [count, setCount] = useState(0);
  const [preview, setPreview] = useState<Summary | null>(null);
  const seen = useRef<string | null | undefined>(undefined);
  const toggle = useRef<HTMLButtonElement>(null);
  const title = english ? "Chat with the seller" : "Chat dengan penjual";
  const close = english ? "Close chat" : "Tutup chat";

  useEffect(() => {
    if (open) return;
    const controller = new AbortController();
    let busy = false;
    async function check() {
      if (busy || document.hidden) return;
      busy = true;
      try {
        const response = await fetch(`/api/chat/${eventId}?unread=1`, { cache: "no-store", signal: controller.signal });
        if (!response.ok) return;
        const data: Summary = await response.json();
        if (controller.signal.aborted || document.hidden) return;
        setCount(data.total);
        if (!data.id) setPreview(null);
        else if (seen.current !== undefined && seen.current !== data.id) setPreview(data);
        seen.current = data.id;
      } catch {
        // Preserve the badge until the next successful poll.
      } finally {
        busy = false;
      }
    }
    check();
    const timer = setInterval(check, 5000);
    document.addEventListener("visibilitychange", check);
    return () => {
      controller.abort();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [eventId, open]);

  useEffect(() => {
    if (!preview) return;
    const timer = setTimeout(() => setPreview(null), 5000);
    return () => clearTimeout(timer);
  }, [preview]);

  function change(next: boolean) {
    setPreview(null);
    setCount(0);
    setOpen(next);
    if (!next) toggle.current?.focus();
  }

  return (
    <div className="fixed right-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-50 flex flex-col items-end gap-3 sm:right-6"
      onKeyDown={(e) => { if (open && e.key === "Escape") change(false); }}>
      {open && (
        <section aria-label={title} className="flex max-h-[calc(100dvh-7rem-env(safe-area-inset-bottom))] w-[min(23rem,calc(100vw-2rem))] flex-col overflow-y-auto rounded-2xl bg-white p-3 shadow-xl ring-1 ring-stone-200">
          <header className="flex items-center justify-between pl-2">
            <h2 className="font-bold text-ink">{title}</h2>
            <button autoFocus type="button" aria-label={close} onClick={() => change(false)} className="size-11 text-xl text-stone-600">&times;</button>
          </header>
          <ChatBox eventId={eventId} role="client" labels={labels} hint={hint} className="h-96 min-h-44" />
        </section>
      )}
      <div aria-live="polite" className={preview ? "" : "sr-only"}>
        {preview && <button type="button" onClick={() => change(true)}
          className="w-[min(18rem,calc(100vw-2rem))] rounded-2xl bg-white p-4 text-left text-sm shadow-lg ring-1 ring-stone-200">
          <strong className="text-olive-700">{labels.them}</strong>
          <span className="line-clamp-2 break-words text-ink">{preview.body}</span>
        </button>}
      </div>
      <button ref={toggle} type="button" aria-expanded={open} onClick={() => change(!open)}
        aria-label={open ? close : count ? `${title}, ${count} ${english ? "unread" : "belum dibaca"}` : title}
        className="relative grid size-14 place-items-center rounded-full bg-olive-700 text-white shadow-lg hover:bg-olive-800">
        <Icon name="chat" className="size-7" />
        {count > 0 && <span className="absolute -top-1 -right-1 min-w-5 rounded-full bg-red-600 px-1 text-xs leading-5 font-bold ring-2 ring-white">{count}</span>}
      </button>
    </div>
  );
}
