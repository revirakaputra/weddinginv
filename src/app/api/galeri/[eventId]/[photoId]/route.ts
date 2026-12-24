import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getEvent } from "@/lib/services";
import { readObject, signedUrl } from "@/lib/storage";
import { canViewEventMedia, imageHeaders } from "@/lib/mediaAccess";
import type { GalleryRow } from "@/lib/gallery";

export const dynamic = "force-dynamic";

// Foto galeri Sinema Kita. Privat seperti foto sampul.
export async function GET(_: Request, { params }: { params: Promise<{ eventId: string; photoId: string }> }) {
  const { eventId, photoId } = await params;
  const db = await getDb();
  const event = await getEvent(db, eventId);
  const row = event ? await db.get<GalleryRow>("SELECT * FROM event_gallery WHERE id = ? AND event_id = ?", photoId, eventId) : undefined;
  if (!event || !row) return new NextResponse("Tidak ditemukan", { status: 404 });
  if (!(await canViewEventMedia(db, event))) return new NextResponse("Tidak diizinkan", { status: 403 });

  const signed = await signedUrl(row.path);
  if (signed) return NextResponse.redirect(signed, { status: 302, headers: { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" } });
  const buf = await readObject(row.path);
  if (!buf) return new NextResponse("Tidak ditemukan", { status: 404 });
  return new NextResponse(new Uint8Array(buf), { headers: imageHeaders });
}
