// Worker Cloudflare: memakai handler Next.js buatan OpenNext, ditambah Cron Trigger harian untuk design studio.
// @ts-ignore `.open-next/worker.js` dibuat saat `opennextjs-cloudflare build`.
import { default as handler } from "./.open-next/worker.js";

type Env = { CRON_SECRET?: string };
type Ctx = { waitUntil(p: Promise<unknown>): void };

export default {
  fetch: handler.fetch,
  async scheduled(_event: unknown, env: Env, ctx: Ctx) {
    const req = new Request("https://cron.internal/api/cron/desain-studio", {
      method: "POST",
      headers: { authorization: `Bearer ${env.CRON_SECRET ?? ""}` },
    });
    ctx.waitUntil(handler.fetch(req, env, ctx));
  },
};
