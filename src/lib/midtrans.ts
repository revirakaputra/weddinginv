// Midtrans Snap (redirect). Hanya server key yang dipakai, dan hanya di server.
// MIDTRANS_IS_PRODUCTION=true untuk transaksi sungguhan; default sandbox.
import { createHash } from "node:crypto";

const isProd = () => process.env.MIDTRANS_IS_PRODUCTION === "true";
const snapBase = () => (isProd() ? "https://app.midtrans.com" : "https://app.sandbox.midtrans.com");
const apiBase = () => (isProd() ? "https://api.midtrans.com" : "https://api.sandbox.midtrans.com");
const auth = () => "Basic " + Buffer.from(`${process.env.MIDTRANS_SERVER_KEY}:`).toString("base64");

export function midtransConfigured() {
  return !!process.env.MIDTRANS_SERVER_KEY;
}
export const midtransSandbox = () => !isProd();

export async function createSnapTransaction(p: {
  orderId: string;
  amount: number;
  itemName: string;
  customer: { name: string; email: string };
  finishUrl: string;
}): Promise<{ redirectUrl: string }> {
  const r = await fetch(`${snapBase()}/snap/v1/transactions`, {
    method: "POST",
    headers: { Authorization: auth(), "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      transaction_details: { order_id: p.orderId, gross_amount: p.amount },
      item_details: [{ id: "undangan", price: p.amount, quantity: 1, name: p.itemName.slice(0, 50) }],
      customer_details: { first_name: p.customer.name.slice(0, 50), email: p.customer.email },
      callbacks: { finish: p.finishUrl },
      expiry: { unit: "hours", duration: 24 },
    }),
  });
  const body = (await r.json().catch(() => ({}))) as { redirect_url?: string; error_messages?: string[] };
  if (!r.ok || !body.redirect_url) throw new Error(`Midtrans ${r.status}: ${(body.error_messages ?? []).join("; ") || "gagal"}`);
  return { redirectUrl: body.redirect_url };
}

export type MidtransStatus = { transaction_status?: string; fraud_status?: string; payment_type?: string; gross_amount?: string; status_code?: string; order_id?: string };

/** Status resmi dari API Midtrans (dipakai untuk memastikan, bukan percaya isi notifikasi saja). */
export async function getTransactionStatus(orderId: string): Promise<MidtransStatus | null> {
  const r = await fetch(`${apiBase()}/v2/${encodeURIComponent(orderId)}/status`, { headers: { Authorization: auth(), Accept: "application/json" }, cache: "no-store" });
  if (!r.ok) return null;
  return (await r.json()) as MidtransStatus;
}

export function verifySignature(n: { order_id?: string; status_code?: string; gross_amount?: string; signature_key?: string }) {
  if (!n.order_id || !n.status_code || !n.gross_amount || !n.signature_key) return false;
  const expected = createHash("sha512").update(n.order_id + n.status_code + n.gross_amount + process.env.MIDTRANS_SERVER_KEY).digest("hex");
  return expected === n.signature_key;
}

export type Outcome = "paid" | "pending" | "failed" | "expired";
export function outcomeOf(s: MidtransStatus | null): Outcome {
  const ts = s?.transaction_status;
  if (ts === "settlement" || (ts === "capture" && (s?.fraud_status ?? "accept") === "accept")) return "paid";
  if (ts === "expire") return "expired";
  if (ts === "deny" || ts === "cancel" || ts === "failure") return "failed";
  return "pending";
}
