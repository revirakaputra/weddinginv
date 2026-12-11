import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { allGuestSecrets, currentUser } from "@/lib/auth";
import { getEvent, guestSecretsAllowEvent } from "@/lib/services";
import { readObject, signedUrl } from "@/lib/storage";

export const dynamic = "force-dynamic";

// Lagu unggahan client: hanya penjual, pemilik acara, atau browser tamu dengan sesi aktif.
export async function GET(req: Request, { params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  const db = await getDb();
  const event = await getEvent(db, eventId);
  if (!event?.music_path || event.music_mode !== "custom") return new NextResponse("Tidak ditemukan", { status: 404 });

  const user = await currentUser();
  const allowed =
    (!!user && (user.role === "admin" || user.id === event.owner_user_id)) ||
    (await guestSecretsAllowEvent(db, event.id, await allGuestSecrets()));
  if (!allowed) return new NextResponse("Tidak diizinkan", { status: 403 });

  const signed = await signedUrl(event.music_path, 3600);
  if (signed) return NextResponse.redirect(signed, { status: 302, headers: { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" } });

  const buf = await readObject(event.music_path);
  if (!buf) return new NextResponse("Tidak ditemukan", { status: 404 });
  const headers: Record<string, string> = { "Content-Type": "audio/mpeg", "Accept-Ranges": "bytes", "Cache-Control": "private, max-age=3600" };
  // Safari memutar audio memakai permintaan Range.
  const m = /bytes=(\d*)-(\d*)/.exec(req.headers.get("range") ?? "");
  if (m) {
    const start = m[1] ? Number(m[1]) : 0;
    const end = m[2] ? Math.min(Number(m[2]), buf.length - 1) : buf.length - 1;
    if (start >= buf.length || start > end) return new NextResponse(null, { status: 416, headers: { "Content-Range": `bytes */${buf.length}` } });
    return new NextResponse(new Uint8Array(buf.subarray(start, end + 1)), {
      status: 206,
      headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${buf.length}`, "Content-Length": String(end - start + 1) },
    });
  }
  return new NextResponse(new Uint8Array(buf), { headers: { ...headers, "Content-Length": String(buf.length) } });
}
