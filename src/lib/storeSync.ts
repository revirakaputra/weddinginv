import { getDb } from "./db";
import { fulfillCheckout, getCheckout, markCheckoutFailed } from "./store";
import { getTransactionStatus, midtransConfigured, outcomeOf } from "./midtrans";

/** Menyamakan status checkout dengan Midtrans. Dipakai webhook dan halaman selesai. */
export async function syncCheckout(id: string) {
  const db = await getDb();
  const co = await getCheckout(db, id);
  if (!co || co.status !== "pending" || !midtransConfigured()) return co;
  const s = await getTransactionStatus(id);
  const o = outcomeOf(s);
  if (o === "paid") {
    if (Number(s?.gross_amount) !== co.amount_idr) {
      console.error("Jumlah pembayaran tidak cocok untuk pesanan", id);
      return co;
    }
    return fulfillCheckout(db, id, s?.payment_type ?? null);
  }
  if (o === "failed" || o === "expired") await markCheckoutFailed(db, id, o);
  return getCheckout(db, id);
}
