import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { guestSecret } from "@/lib/auth";
import { getPackage, guestView, resolveLink } from "@/lib/services";
import { readObject, signedUrl } from "@/lib/storage";
import { imageHeaders } from "@/lib/mediaAccess";
import { isGalleryTheme, listGallery } from "@/lib/gallery";

export const dynamic = "force-dynamic";

// Foto pembuka Sinema Kita di halaman sampul, sebelum tamu mengetuk "Buka undangan".
// Hanya foto pertama, dan hanya untuk browser yang memang bisa membuka undangan ini (link aktif, belum dipakai
// perangkat lain). Orang yang sama akan melihat foto ini sesaat kemudian setelah mengetuk.
export async function GET(_: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const db = await getDb();
  const r = await resolveLink(db, token);
  if (!r) return new NextResponse("Tidak ditemukan", { status: 404 });
  const v = await guestView(db, token, await guestSecret(r.inv.id));
  if (v.kind !== "cover" && v.kind !== "open") return new NextResponse("Tidak diizinkan", { status: 403 });
  const ev = v.event;
  if (!isGalleryTheme(ev.theme) || !(await getPackage(db, ev.package_code))?.allows_photo) return new NextResponse("Tidak ditemukan", { status: 404 });
  const first = (await listGallery(db, ev.id))[0];
  const path = first?.path ?? ev.photo_path;
  if (!path) return new NextResponse("Tidak ditemukan", { status: 404 });

  const signed = await signedUrl(path);
  if (signed) return NextResponse.redirect(signed, { status: 302, headers: { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" } });
  const buf = await readObject(path);
  if (!buf) return new NextResponse("Tidak ditemukan", { status: 404 });
  return new NextResponse(new Uint8Array(buf), { headers: { ...imageHeaders, "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" } });
}
