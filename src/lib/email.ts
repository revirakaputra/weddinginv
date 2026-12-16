// Pengiriman email. Dua jalur, dipilih dari environment variable (kunci hanya dibaca di server):
//  1. Gmail (SMTP + App Password): SMTP_USER + SMTP_PASS — gratis, bisa ke email siapa saja (~500/hari).
//  2. Resend: RESEND_API_KEY + EMAIL_FROM — butuh domain terverifikasi untuk mengirim ke client.
// Bila keduanya diisi, Gmail dipakai. Tanpa keduanya: di development email disimpan ke data/outbox/*.html;
// di production pengiriman ditolak dengan pesan jelas agar penjual bisa kirim ulang dari dashboard.
import { promises as fs } from "node:fs";
import path from "node:path";
import nodemailer from "nodemailer";

export type Mail = { to: string; subject: string; html: string; text: string };
export type SendResult = { ok: true; id: string } | { ok: false; error: string };
export type EmailProvider = "gmail" | "resend" | null;

export function emailProvider(): EmailProvider {
  if (process.env.SMTP_USER && process.env.SMTP_PASS) return "gmail";
  if (process.env.RESEND_API_KEY && process.env.EMAIL_FROM) return "resend";
  return null;
}
export const emailConfigured = () => emailProvider() !== null;

/** Nama pengirim untuk Gmail: dari EMAIL_FROM_NAME, atau nama di EMAIL_FROM ("Nama <alamat>"). */
function senderName() {
  const explicit = process.env.EMAIL_FROM_NAME?.trim();
  if (explicit) return explicit;
  const m = process.env.EMAIL_FROM?.match(/^\s*"?([^"<]+?)"?\s*</);
  return m?.[1]?.trim() || "Undangan Digital";
}

async function viaGmail(mail: Mail): Promise<SendResult> {
  const user = process.env.SMTP_USER!.trim();
  try {
    const transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST || "smtp.gmail.com",
      port: Number(process.env.SMTP_PORT || 465),
      secure: Number(process.env.SMTP_PORT || 465) === 465,
      // App Password Google ditampilkan dengan spasi; spasi dibuang.
      auth: { user, pass: process.env.SMTP_PASS!.replace(/\s+/g, "") },
    });
    // Gmail hanya mengizinkan alamat pengirim = akun itu sendiri; nama pengirim boleh bebas.
    const info = await transport.sendMail({ from: { name: senderName(), address: user }, to: mail.to, subject: mail.subject, html: mail.html, text: mail.text });
    return { ok: true, id: info.messageId ?? "" };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "gagal";
    // Pesan yang sering muncul bila App Password salah / verifikasi 2 langkah belum aktif.
    if (/Invalid login|Username and Password not accepted|535/i.test(msg)) {
      return { ok: false, error: "Gmail menolak login: periksa SMTP_USER dan App Password (bukan kata sandi Gmail biasa)" };
    }
    return { ok: false, error: `Gmail: ${msg.slice(0, 200)}` };
  }
}

async function viaResend(mail: Mail): Promise<SendResult> {
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [mail.to], subject: mail.subject, html: mail.html, text: mail.text }),
    });
    const body = (await r.json().catch(() => ({}))) as { id?: string; message?: string };
    if (!r.ok) return { ok: false, error: `Resend ${r.status}: ${body.message ?? "gagal"}` };
    return { ok: true, id: body.id ?? "" };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "network error" };
  }
}

export async function sendEmail(mail: Mail): Promise<SendResult> {
  const provider = emailProvider();
  if (provider === "gmail") return viaGmail(mail);
  if (provider === "resend") return viaResend(mail);
  if (process.env.NODE_ENV === "production") return { ok: false, error: "Pengirim email belum diatur (SMTP_USER + SMTP_PASS, atau RESEND_API_KEY + EMAIL_FROM)" };
  const dir = path.join(process.cwd(), "data", "outbox");
  await fs.mkdir(dir, { recursive: true });
  const id = `${Date.now()}-${mail.to.replace(/[^a-z0-9]/gi, "_")}`;
  await fs.writeFile(path.join(dir, `${id}.html`), `<!-- To: ${mail.to} | ${mail.subject} -->\n${mail.html}`);
  return { ok: true, id: `outbox:${id}` };
}
