"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Msg = { id: string; sender: "client" | "admin"; body: string; created_at: string };
export type Labels = { placeholder: string; send: string; sending: string; empty: string; me: string; them: string; failed: string };

const time = new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/**
 * Kotak chat satu acara. Mengambil pesan baru tiap beberapa detik selama tab terlihat (ringan untuk Workers),
 * dan langsung saat tab dibuka lagi.
 */
export default function ChatBox({ eventId, role, labels, hint, pollMs = 5000, className = "" }: {
  eventId: string; role: "client" | "admin"; labels: Labels; hint?: string; pollMs?: number; className?: string;
}) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const last = useRef<string | undefined>(undefined);

  const add = useCallback((incoming: Msg[]) => {
    if (!incoming.length) return;
    setMessages((cur) => {
      const seen = new Set(cur.map((m) => m.id));
      const next = [...cur, ...incoming.filter((m) => !seen.has(m.id))];
      next.sort((a, b) => a.created_at.localeCompare(b.created_at));
      return next;
    });
  }, []);

  const poll = useCallback(async () => {
    const q = last.current ? `?after=${encodeURIComponent(last.current)}` : "";
    const r = await fetch(`/api/chat/${eventId}${q}`, { cache: "no-store" }).catch(() => null);
    if (r?.ok) {
      const { messages } = await r.json() as { messages: Msg[] };
      // Only advance on GET so a concurrent reply isn't skipped after sending.
      const newest = messages.at(-1)?.created_at;
      if (newest && (!last.current || newest > last.current)) last.current = newest;
      add(messages);
    }
    setLoaded(true);
  }, [eventId, add]);

  useEffect(() => {
    poll();
    const id = setInterval(() => { if (document.visibilityState === "visible") poll(); }, pollMs);
    const onShow = () => { if (document.visibilityState === "visible") poll(); };
    document.addEventListener("visibilitychange", onShow);
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", onShow); };
  }, [poll, pollMs]);

  useEffect(() => {
    const el = list.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    setError("");
    const r = await fetch(`/api/chat/${eventId}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ body }) }).catch(() => null);
    const data = r ? await r.json().catch(() => ({})) : {};
    if (r?.ok && data.message) {
      add([data.message as Msg]);
      setText("");
    } else {
      setError(data.error ?? labels.failed);
    }
    setSending(false);
  }

  return (
    <div className={`flex flex-col ${className}`}>
      <div ref={list} className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto rounded-xl bg-stone-50 p-3" aria-live="polite" aria-label="Chat">
        {hint && <p className="mx-auto mb-1 max-w-xs text-center text-xs font-light text-stone-400">{hint}</p>}
        {loaded && messages.length === 0 && <p className="m-auto text-sm text-stone-500">{labels.empty}</p>}
        {messages.map((m) => {
          const mine = m.sender === role;
          return (
            <div key={m.id} className={`max-w-[85%] ${mine ? "self-end text-right" : "self-start"}`}>
              <p className={`whitespace-pre-wrap break-words rounded-2xl px-3 py-2 text-left text-sm ${mine ? "rounded-br-md bg-olive-700 text-white" : "rounded-bl-md bg-white text-ink ring-1 ring-stone-200"}`}>{m.body}</p>
              <p className="mt-0.5 px-1 text-[11px] text-stone-500">{mine ? labels.me : labels.them} · {time.format(new Date(m.created_at))}</p>
            </div>
          );
        })}
      </div>
      <form onSubmit={send} className="mt-3 flex items-end gap-2">
        <label htmlFor={`chat-${eventId}`} className="sr-only">{labels.placeholder}</label>
        <textarea id={`chat-${eventId}`} value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} rows={2} placeholder={labels.placeholder}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) send(e); }}
          className="input min-w-0 min-h-11 resize-none text-base sm:text-sm" />
        <button type="submit" disabled={sending || !text.trim()} className="btn-primary h-11 shrink-0">{sending ? labels.sending : labels.send}</button>
      </form>
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
    </div>
  );
}
