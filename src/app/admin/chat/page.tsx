import Link from "next/link";
import { getDb } from "@/lib/db";
import { sellerInbox } from "@/lib/chat";

export const metadata = { title: "Chat — Seller Area" };
export const dynamic = "force-dynamic";

const when = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jakarta", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export default async function ChatInbox() {
  const rows = await sellerInbox(await getDb());
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-ink">Chat</h1>
        <p className="text-sm text-stone-600">Messages from clients on packages with chat. Clients see that you reply 09:00–17:00 WIB.</p>
      </div>
      {rows.length === 0 ? (
        <p className="card p-6 text-sm text-stone-600">No messages yet.</p>
      ) : (
        <ul className="card divide-y divide-stone-100">
          {rows.map((r) => (
            <li key={r.event_id}>
              <Link href={`/admin/chat/${r.event_id}`} className="flex items-start gap-3 p-4 hover:bg-olive-50">
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className={`truncate ${r.unread ? "font-bold" : "font-semibold"} text-ink`}>{r.couple_label}</span>
                    {r.unread > 0 && <span className="rounded-full bg-olive-700 px-2 text-xs font-bold text-white">{r.unread}</span>}
                  </span>
                  <span className="block truncate text-xs text-stone-500">{r.client_email}</span>
                  <span className={`mt-1 block truncate text-sm ${r.unread ? "text-ink" : "text-stone-600"}`}>{r.last_sender === "admin" ? "You: " : ""}{r.last_body}</span>
                </span>
                <span className="shrink-0 text-xs text-stone-500">{when.format(new Date(r.last_at))}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
