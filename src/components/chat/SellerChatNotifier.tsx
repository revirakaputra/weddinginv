"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

type Unread = { total: number; latest: { id: string; event_id: string; couple_label: string; body: string } | null };

/**
 * Notifikasi pesan pembeli di semua halaman penjual: lencana jumlah belum dibaca di menu Chat dan
 * pop-up kecil saat pesan baru masuk. Memeriksa tiap 15 detik selama tab terlihat.
 */
export default function SellerChatNotifier({ initial }: { initial: number }) {
  const [total, setTotal] = useState(initial);
  const [toast, setToast] = useState<Unread["latest"]>(null);
  const seen = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    let stop = false;
    const check = async () => {
      if (document.visibilityState !== "visible") return;
      const r = await fetch("/api/chat/unread", { cache: "no-store" }).catch(() => null);
      if (!r?.ok || stop) return;
      const data = (await r.json()) as Unread;
      setTotal(data.total);
      const id = data.latest?.id ?? null;
      // Pemeriksaan pertama hanya mencatat pesan yang sudah ada; pop-up untuk pesan yang datang setelahnya.
      if (seen.current !== undefined && id && id !== seen.current && !location.pathname.endsWith(`/chat/${data.latest!.event_id}`)) setToast(data.latest);
      seen.current = id;
    };
    check();
    const t = setInterval(check, 15000);
    document.addEventListener("visibilitychange", check);
    return () => { stop = true; clearInterval(t); document.removeEventListener("visibilitychange", check); };
  }, []);

  useEffect(() => {
    document.title = document.title.replace(/^\(\d+\) /, "");
    if (total > 0) document.title = `(${total}) ${document.title}`;
  }, [total]);

  return (
    <>
      <Link href="/admin/chat" className="inline-flex items-center gap-1.5 hover:underline">
        Chat
        {total > 0 && <span className="rounded-full bg-gold-400 px-1.5 text-[11px] font-bold text-olive-800" aria-label={`${total} unread`}>{total}</span>}
      </Link>
      {toast && (
        <div role="status" className="fixed bottom-4 right-4 z-50 w-[min(22rem,calc(100vw-2rem))] rounded-xl bg-white p-4 text-ink shadow-xl ring-1 ring-stone-200">
          <p className="text-xs font-semibold text-olive-700">New message · {toast.couple_label}</p>
          <p className="mt-1 line-clamp-2 text-sm text-stone-700">{toast.body}</p>
          <div className="mt-3 flex gap-2">
            <Link href={`/admin/chat/${toast.event_id}`} onClick={() => setToast(null)} className="btn-primary btn-sm">Open chat</Link>
            <button type="button" onClick={() => setToast(null)} className="btn-secondary btn-sm">Dismiss</button>
          </div>
        </div>
      )}
    </>
  );
}
