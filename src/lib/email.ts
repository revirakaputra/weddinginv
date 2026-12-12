// Pengiriman email lewat Resend (https://resend.com). Kunci hanya dibaca di server.
// Tanpa RESEND_API_KEY: di development email disimpan ke data/outbox/*.html (tidak pernah ke log);
// di production pengiriman ditolak dengan pesan jelas agar penjual bisa kirim ulang dari dashboard.
import { promises as fs } from "node:fs";
import path from "node:path";

export type Mail = { to: string; subject: string; html: string; text: string };
export type SendResult = { ok: true; id: string } | { ok: false; error: string };

export function emailConfigured() {
  return !!process.env.RESEND_API_KEY && !!process.env.EMAIL_FROM;
}

export async function sendEmail(mail: Mail): Promise<SendResult> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from) {
    if (process.env.NODE_ENV === "production") return { ok: false, error: "RESEND_API_KEY / EMAIL_FROM belum diisi" };
    const dir = path.join(process.cwd(), "data", "outbox");
    await fs.mkdir(dir, { recursive: true });
    const id = `${Date.now()}-${mail.to.replace(/[^a-z0-9]/gi, "_")}`;
    await fs.writeFile(path.join(dir, `${id}.html`), `<!-- To: ${mail.to} | ${mail.subject} -->\n${mail.html}`);
    return { ok: true, id: `outbox:${id}` };
  }
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [mail.to], subject: mail.subject, html: mail.html, text: mail.text }),
    });
    const body = (await r.json().catch(() => ({}))) as { id?: string; message?: string };
    if (!r.ok) return { ok: false, error: `Resend ${r.status}: ${body.message ?? "gagal"}` };
    return { ok: true, id: body.id ?? "" };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "network error" };
  }
}
