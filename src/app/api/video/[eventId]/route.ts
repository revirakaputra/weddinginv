import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getDb } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { AppError, getEvent } from "@/lib/services";
import { readObjectRange, signedUrl } from "@/lib/storage";
import { canEditEventMedia, canViewEventMedia } from "@/lib/mediaAccess";
import { MAX_VIDEO_BYTES, saveVideoFile } from "@/lib/gallery";

export const dynamic = "force-dynamic";

const CHUNK = 4 * 1024 * 1024;

// Video prewedding. Diputar lewat permintaan Range (wajib untuk Safari iPhone), potongan maks. 4 MB per permintaan.
export async function GET(req: Request, { params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  const db = await getDb();
  const event = await getEvent(db, eventId);
  if (!event?.video_path) return new NextResponse("Tidak ditemukan", { status: 404 });
  if (!(await canViewEventMedia(db, event))) return new NextResponse("Tidak diizinkan", { status: 403 });

  const signed = await signedUrl(event.video_path, 3600);
  if (signed) return NextResponse.redirect(signed, { status: 302, headers: { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" } });

  const m = /bytes=(\d*)-(\d*)/.exec(req.headers.get("range") ?? "");
  const start = m?.[1] ? Number(m[1]) : 0;
  const askedEnd = m?.[2] ? Number(m[2]) : null;
  const end = Math.min(askedEnd ?? start + CHUNK - 1, start + CHUNK - 1);
  const part = await readObjectRange(event.video_path, start, end);
  if (!part) return new NextResponse("Tidak ditemukan", { status: 404 });
  if (start >= part.size) return new NextResponse(null, { status: 416, headers: { "Content-Range": `bytes */${part.size}` } });
  return new NextResponse(part.body, {
    status: 206,
    headers: {
      "Content-Type": event.video_type || "video/mp4",
      "Accept-Ranges": "bytes",
      "Content-Range": `bytes ${part.start}-${part.end}/${part.size}`,
      "Content-Length": String(part.length),
      "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

// Unggah video: badan permintaan = file video. Hanya pemilik acara atau penjual.
export async function POST(req: Request, { params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  const origin = req.headers.get("origin");
  if (origin && new URL(origin).host !== new URL(req.url).host && origin !== process.env.APP_URL) return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
  const db = await getDb();
  const event = await getEvent(db, eventId);
  const user = await currentUser();
  const en = user?.locale === "en";
  if (!event) return NextResponse.json({ error: en ? "Event not found." : "Acara tidak ditemukan." }, { status: 404 });
  if (!(await canEditEventMedia(event))) return NextResponse.json({ error: en ? "Not allowed." : "Tidak diizinkan." }, { status: 403 });
  const declared = Number(req.headers.get("content-length") ?? "0");
  if (declared > MAX_VIDEO_BYTES) return NextResponse.json({ error: en ? "The video must be 40 MB or smaller." : "Ukuran video maksimal 40 MB." }, { status: 413 });
  try {
    const body = new Uint8Array(await req.arrayBuffer());
    await saveVideoFile(db, eventId, body, req.headers.get("content-type") ?? "");
  } catch (e) {
    const msg = e instanceof AppError ? e.text(en ? "en" : "id") : en ? "The video could not be saved. Try again." : "Video gagal disimpan. Coba lagi.";
    if (!(e instanceof AppError)) console.error("Unggah video gagal", e);
    return NextResponse.json({ error: msg }, { status: 400 });
  }
  revalidatePath("/dashboard");
  return NextResponse.json({ ok: true });
}
