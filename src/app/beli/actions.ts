"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { AppError, getPackage } from "@/lib/services";
import { applyPercent, checkDiscount, createCheckout, fulfillCheckout } from "@/lib/store";
import { createSnapTransaction, midtransConfigured } from "@/lib/midtrans";
import { isLocale } from "@/lib/format";
import { appUrl } from "@/lib/util";
import { storeLocale } from "@/lib/storeLocale";
import { STORE } from "@/lib/i18n/store";
import { designName } from "@/lib/designName";

export async function setStoreLocaleAction(locale: string) {
  if (!isLocale(locale)) return;
  (await cookies()).set("bahasa", locale, { path: "/", sameSite: "lax", maxAge: 365 * 86400 });
}

export type DiscountCheck = { ok: true; code: string; percent: number; discount: number; amount: number } | { ok: false; error: string };

export async function checkDiscountAction(code: string, packageCode: string): Promise<DiscountCheck> {
  const t = STORE[await storeLocale()];
  const db = await getDb();
  const pkg = await getPackage(db, packageCode);
  if (!pkg || typeof code !== "string") return { ok: false, error: t.discountErr.unknown };
  const d = await checkDiscount(db, code);
  if (!d.ok) return { ok: false, error: t.discountErr[d.reason] };
  return { ok: true, code: d.code, percent: d.percent, ...applyPercent(pkg.price_idr, d.percent) };
}

export type CheckoutState = null | { error: string; values: Record<string, string> };

export async function startCheckoutAction(_: CheckoutState, fd: FormData): Promise<CheckoutState> {
  const locale = await storeLocale();
  const t = STORE[locale];
  const values = Object.fromEntries([...fd.entries()].filter(([, v]) => typeof v === "string")) as Record<string, string>;
  const simulate = values.simulate === "1" && process.env.NODE_ENV !== "production" && !midtransConfigured();
  const db = await getDb();
  let co;
  try {
    co = await createCheckout(db, {
      email: values.email ?? "",
      name: values.name ?? "",
      coupleLabel: values.couple ?? "",
      eventDate: values.eventDate ?? "",
      packageCode: values.package ?? "",
      design: values.design ?? "",
      locale: values.invLocale ?? locale,
      discountCode: values.discount,
    });
  } catch (e) {
    return { error: e instanceof AppError ? e.text(locale) : t.failed, values };
  }

  // Gratis (diskon 100%) atau simulasi development: langsung lunas tanpa gateway.
  if (co.amount_idr === 0 || simulate) {
    await fulfillCheckout(db, co.id, co.amount_idr === 0 ? "gratis" : "simulasi");
    redirect(`/beli/selesai?order_id=${encodeURIComponent(co.id)}`);
  }
  if (!midtransConfigured()) return { error: t.notReady, values };

  let url: string;
  try {
    const theme = (await designName(db, co.design_slug ?? co.theme, locale)) ?? co.theme;
    const pkg = t.packages[co.package_code as "klasik" | "potret"].name;
    url = (
      await createSnapTransaction({
        orderId: co.id,
        amount: co.amount_idr,
        itemName: `${theme} - ${pkg}`,
        customer: { name: co.name, email: co.email },
        finishUrl: `${appUrl()}/beli/selesai?order_id=${encodeURIComponent(co.id)}`,
      })
    ).redirectUrl;
  } catch (e) {
    console.error("Midtrans gagal:", e instanceof Error ? e.message : e);
    return { error: t.failed, values };
  }
  redirect(url);
}
