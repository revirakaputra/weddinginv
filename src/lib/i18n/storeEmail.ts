import { formatRupiah, type Locale } from "../format";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function accessEmail(locale: Locale, d: { name: string; couple: string; url: string; hasPassword: boolean; orderId: string; amount: number }) {
  const id = locale === "id";
  const subject = id ? `Undangan digital ${d.couple} siap diatur` : `Your digital invitation for ${d.couple} is ready`;
  const lines = id
    ? [
        `Halo ${d.name},`,
        `Terima kasih, pembayaran pesanan ${d.orderId} (${formatRupiah(d.amount)}) sudah kami terima.`,
        d.hasPassword
          ? "Masuk ke dashboard dengan email dan kata sandi Anda untuk mengatur undangan baru ini."
          : "Klik tombol di bawah untuk membuat kata sandi dan mulai mengatur undangan. Link berlaku 7 hari dan hanya bisa dipakai sekali.",
      ]
    : [
        `Hi ${d.name},`,
        `Thank you, we have received the payment for order ${d.orderId} (${formatRupiah(d.amount)}).`,
        d.hasPassword
          ? "Sign in to your dashboard with your email and password to set up this new invitation."
          : "Click the button below to create a password and start setting up your invitation. The link is valid for 7 days and can be used once.",
      ];
  const cta = id ? (d.hasPassword ? "Masuk ke dashboard" : "Buat kata sandi & mulai") : d.hasPassword ? "Sign in to dashboard" : "Create password & start";
  const foot = id ? "Email ini dikirim otomatis. Abaikan bila Anda tidak merasa memesan." : "This email was sent automatically. Ignore it if you did not place this order.";
  const html = `<!doctype html><html><body style="margin:0;background:#f8f1e2;font-family:Arial,sans-serif;color:#2f2a22">
<div style="max-width:520px;margin:0 auto;padding:32px 20px">
<p style="font-size:12px;letter-spacing:4px;text-transform:uppercase;color:#8f6d33;text-align:center;margin:0">${id ? "Undangan Digital" : "Digital Invitation"}</p>
<h1 style="font-family:Georgia,serif;font-style:italic;font-weight:normal;text-align:center;color:#343a24;font-size:30px;margin:12px 0 24px">${esc(d.couple)}</h1>
${lines.map((l) => `<p style="font-size:15px;line-height:1.6;margin:0 0 14px">${esc(l)}</p>`).join("")}
<p style="text-align:center;margin:28px 0"><a href="${esc(d.url)}" style="background:#59633a;color:#fff;text-decoration:none;padding:14px 28px;border-radius:999px;font-weight:bold;display:inline-block">${esc(cta)}</a></p>
<p style="font-size:12px;color:#6b645a;word-break:break-all">${esc(d.url)}</p>
<p style="font-size:12px;color:#6b645a;margin-top:24px">${esc(foot)}</p>
</div></body></html>`;
  const text = `${lines.join("\n\n")}\n\n${cta}: ${d.url}\n\n${foot}`;
  return { subject, html, text };
}
