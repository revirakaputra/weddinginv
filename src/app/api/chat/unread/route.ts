// Jumlah pesan pembeli yang belum dibaca, untuk notifikasi di halaman penjual (dipanggil berkala).
import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { sellerUnread } from "@/lib/chat";

export const dynamic = "force-dynamic";

export async function GET() {
  if ((await currentUser())?.role !== "admin") return new Response(null, { status: 403 });
  return NextResponse.json(await sellerUnread(await getDb()), { headers: { "Cache-Control": "no-store" } });
}
