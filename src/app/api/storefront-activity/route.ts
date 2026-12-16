import { currentUser } from "@/lib/auth";
import { recordStorefrontActivity, type StorefrontStage } from "@/lib/analytics";
import { getDb } from "@/lib/db";

const stages = new Set<string>(["showcase", "design", "preview", "checkout"]);
const browserId = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const designSlug = /^[a-z0-9][a-z0-9-]{1,47}$/;

export async function POST(request: Request) {
  if (request.headers.get("sec-fetch-site") !== "same-origin") return new Response(null, { status: 403 });
  const input = await request.json().catch(() => null);
  if (
    !input || typeof input.stage !== "string" || !stages.has(input.stage) ||
    typeof input.visitor !== "string" || !browserId.test(input.visitor) ||
    typeof input.slug !== "string" || (input.stage === "showcase" ? input.slug !== "" : !designSlug.test(input.slug))
  ) return new Response(null, { status: 400 });

  const db = await getDb();
  if ((await currentUser())?.role !== "admin") {
    await recordStorefrontActivity(db, input.stage as StorefrontStage, input.slug, input.visitor);
  }
  return new Response(null, { status: 204 });
}
