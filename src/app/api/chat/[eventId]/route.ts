// Chat satu acara. Pembeli hanya untuk acaranya sendiri dan paket yang mengizinkan chat; penjual untuk semua acara.
import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getEvent, AppError } from "@/lib/services";
import { buyerUnread, chatAllowed, listMessages, markRead, sendMessage, type ChatSender } from "@/lib/chat";

export const dynamic = "force-dynamic";

async function access(eventId: string): Promise<{ role: ChatSender } | Response> {
  const user = await currentUser();
  if (!user) return new Response(null, { status: 401 });
  const db = await getDb();
  const event = await getEvent(db, eventId);
  if (!event) return new Response(null, { status: 404 });
  if (user.role === "admin") return { role: "admin" };
  if (event.owner_user_id !== user.id || !(await chatAllowed(db, event))) return new Response(null, { status: 403 });
  return { role: "client" };
}

export async function GET(request: Request, { params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  const a = await access(eventId);
  if (a instanceof Response) return a;
  const after = new URL(request.url).searchParams.get("after") ?? undefined;
  const db = await getDb();
  if (a.role === "client" && new URL(request.url).searchParams.has("unread")) {
    return NextResponse.json(await buyerUnread(db, eventId), { headers: { "Cache-Control": "no-store" } });
  }
  const messages = await listMessages(db, eventId, after && /^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/.test(after) ? after : undefined);
  if (messages.some((m) => m.sender !== a.role)) await markRead(db, eventId, a.role);
  return NextResponse.json({ messages }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request, { params }: { params: Promise<{ eventId: string }> }) {
  if (request.headers.get("sec-fetch-site") !== "same-origin") return new Response(null, { status: 403 });
  const { eventId } = await params;
  const a = await access(eventId);
  if (a instanceof Response) return a;
  const input = await request.json().catch(() => null);
  if (!input || typeof input.body !== "string") return new Response(null, { status: 400 });
  try {
    const message = await sendMessage(await getDb(), eventId, a.role, input.body);
    return NextResponse.json({ message });
  } catch (e) {
    if (e instanceof AppError) return NextResponse.json({ error: e.text(a.role === "admin" ? "en" : "id") }, { status: 400 });
    throw e;
  }
}
