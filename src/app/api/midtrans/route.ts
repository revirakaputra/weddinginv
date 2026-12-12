// Notifikasi pembayaran Midtrans (Payment Notification URL: <APP_URL>/api/midtrans).
// Tanda tangan diverifikasi, lalu status dipastikan lagi lewat API Midtrans sebelum pesanan dibuat.
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getCheckout } from "@/lib/store";
import { midtransConfigured, verifySignature } from "@/lib/midtrans";
import { syncCheckout } from "@/lib/storeSync";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!midtransConfigured()) return NextResponse.json({ ok: false }, { status: 503 });
  const n = (await req.json().catch(() => null)) as Record<string, string> | null;
  if (!n || !verifySignature(n)) return NextResponse.json({ ok: false }, { status: 401 });
  const db = await getDb();
  const co = await getCheckout(db, n.order_id);
  if (!co) return NextResponse.json({ ok: true }); // bukan pesanan kita; jangan minta dikirim ulang
  await syncCheckout(co.id);
  return NextResponse.json({ ok: true });
}

