import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { allGuestSecrets, currentUser } from "@/lib/auth";
import { getEvent, getPackage, guestSecretsAllowEvent } from "@/lib/services";
import { readPhoto } from "@/lib/photos";
import { signedUrl } from "@/lib/storage";

export const dynamic = "force-dynamic";

// Foto bersifat privat: hanya penjual, pemilik acara, atau browser tamu dengan sesi aktif pada acara ini.
export async function GET(_req: Request, { params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  const db = await getDb();
  const event = await getEvent(db, eventId);
  if (!event?.photo_path) return new NextResponse("Tidak ditemukan", { status: 404 });

  const user = await currentUser();
  let allowed = !!user && (user.role === "admin" || user.id === event.owner_user_id);
  if (!allowed) {
    const pkg = await getPackage(db, event.package_code);
    allowed = !!pkg?.allows_photo && await guestSecretsAllowEvent(db, event.id, await allGuestSecrets());
  }
  if (!allowed) return new NextResponse("Tidak diizinkan", { status: 403 });

  // R2: arahkan browser ke link bertanda tangan berumur pendek (foto tidak lewat server, hemat kuota hosting).
  const signed = await signedUrl(event.photo_path);
  if (signed) {
    return NextResponse.redirect(signed, { status: 302, headers: { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" } });
  }
  const buf = await readPhoto(event.photo_path);
  if (!buf) return new NextResponse("Tidak ditemukan", { status: 404 });
  return new NextResponse(new Uint8Array(buf), {
    headers: { "Content-Type": "image/webp", "Cache-Control": "private, max-age=3600", "X-Content-Type-Options": "nosniff" },
  });
}
