// Dipanggil Cron Trigger Cloudflare (lihat worker.ts dan wrangler.jsonc) setiap hari pukul 09.00 WIB.
// Menggantikan Netlify scheduled function lama. Hanya menerima panggilan dengan CRON_SECRET yang benar.
import { timingSafeEqual } from "node:crypto";
import { getDb } from "@/lib/db";
import { generateCandidate } from "@/lib/designStudio";

export const dynamic = "force-dynamic";

function authorized(req: Request) {
  const secret = process.env.CRON_SECRET;
  const given = req.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  if (!secret || given.length !== secret.length) return false;
  return timingSafeEqual(Buffer.from(given), Buffer.from(secret));
}

export async function POST(req: Request) {
  if (!authorized(req)) return new Response("Tidak diizinkan", { status: 401 });
  const day = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(new Date());
  await generateCandidate(await getDb(), "", day);
  return new Response(null, { status: 204 });
}
