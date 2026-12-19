import Link from "next/link";
import { notFound } from "next/navigation";
import { getDb } from "@/lib/db";
import { getEvent } from "@/lib/services";
import { chatAllowed } from "@/lib/chat";
import ChatBox from "@/components/chat/ChatBox";

export const dynamic = "force-dynamic";

export default async function SellerChat({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  const db = await getDb();
  const event = await getEvent(db, eventId);
  if (!event) notFound();
  const allowed = await chatAllowed(db, event);
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Link href="/admin/chat" className="text-sm text-olive-700 hover:underline">← All chats</Link>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h1 className="text-2xl font-bold text-ink">{event.couple_label}</h1>
        <Link href={`/admin/pesanan/${event.id}`} className="btn-secondary btn-sm">Order details</Link>
      </div>
      {!allowed && <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">This order&apos;s package has no chat, so the client cannot send new messages.</p>}
      <section className="card p-4">
        <ChatBox eventId={event.id} role="admin" className="h-[60vh]"
          labels={{ placeholder: "Write a reply…", send: "Send", sending: "Sending…", empty: "No messages yet.", me: "You", them: "Client", failed: "The message could not be sent. Try again." }} />
      </section>
    </div>
  );
}
