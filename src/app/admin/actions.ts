"use server";

import { revalidatePath } from "next/cache";
import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { AppError, createAccessLink, createOrder, getEvent, getUserByEmail, updateOrderConfig, updatePackage } from "@/lib/services";
import { appUrl } from "@/lib/util";
import { deleteDiscount, getCheckout, savePromo, saveDiscount, sendAccessEmail, setDiscountActive, type Promo } from "@/lib/store";

export type OrderState =
  | null
  | { error: string; values?: Record<string, string> }
  | { ok: true; eventId: string; email: string; newUser: boolean; duplicate: boolean; accessUrl: string | null };

export async function createOrderAction(_: OrderState, fd: FormData): Promise<OrderState> {
  await requireAdmin();
  const values = Object.fromEntries([...fd.entries()].filter(([, v]) => typeof v === "string")) as Record<string, string>;
  try {
    const res = await createOrder(await getDb(), {
      coupleLabel: values.couple ?? "",
      clientEmail: values.email ?? "",
      packageCode: values.package ?? "",
      linkQuota: Number(values.quota),
      eventDate: values.eventDate || undefined,
      activeUntil: values.activeUntil || undefined,
      idempotencyKey: values.idem ?? "",
    });
    const db = await getDb();
    const user = (await getUserByEmail(db, values.email ?? ""))!;
    // Link akses dibuat bila client belum punya kata sandi (akun baru atau belum pernah masuk).
    const accessUrl = !res.duplicate && !user.password_hash ? `${appUrl()}/masuk/${await createAccessLink(db, res.userId)}` : null;
    revalidatePath("/admin");
    return { ok: true, eventId: res.eventId, email: user.email, newUser: res.newUser, duplicate: res.duplicate, accessUrl };
  } catch (e) {
    if (e instanceof AppError) return { error: e.text("en"), values };
    console.error("createOrder gagal", e instanceof Error ? e.message : e);
    return { error: "The order could not be saved and nothing was recorded. Check the fields and press Save again.", values };
  }
}

export type SimpleState = null | { error?: string; ok?: string; url?: string };

export async function updateOrderAction(_: SimpleState, fd: FormData): Promise<SimpleState> {
  await requireAdmin();
  const id = String(fd.get("eventId"));
  try {
    await updateOrderConfig(await getDb(), id, {
      packageCode: String(fd.get("package")),
      linkQuota: Number(fd.get("quota")),
      activeUntil: String(fd.get("activeUntil")),
      paymentStatus: "lunas",
    });
    revalidatePath(`/admin/pesanan/${id}`);
    revalidatePath("/admin");
    return { ok: "Changes saved. They apply immediately for the client and the guest pages." };
  } catch (e) {
    if (e instanceof AppError) return { error: e.text("en") };
    return { error: "Changes could not be saved. Please try again." };
  }
}

export async function newAccessLinkAction(_: SimpleState, fd: FormData): Promise<SimpleState> {
  await requireAdmin();
  const ev = await getEvent(await getDb(), String(fd.get("eventId")));
  if (!ev) return { error: "Order not found." };
  const token = await createAccessLink(await getDb(), ev.owner_user_id);
  return { ok: "New access link created (valid for 7 days, single-use).", url: `${appUrl()}/masuk/${token}` };
}

export async function updatePackageAction(_: SimpleState, fd: FormData): Promise<SimpleState> {
  await requireAdmin();
  try {
    await updatePackage(await getDb(), String(fd.get("code")), Number(fd.get("price")), Number(fd.get("quota")));
    revalidatePath("/admin/paket");
    return { ok: "Package settings saved. New prices apply to future orders." };
  } catch (e) {
    return { error: e instanceof AppError ? e.text("en") : "Could not save." };
  }
}

// ---------- Toko: promo, kode diskon, email ----------
export async function savePromoAction(_: SimpleState, fd: FormData): Promise<SimpleState> {
  await requireAdmin();
  const g = (k: string) => String(fd.get(k) ?? "");
  const p: Promo = {
    enabled: fd.get("enabled") === "on",
    title: { id: g("title_id"), en: g("title_en") },
    body: { id: g("body_id"), en: g("body_en") },
    code: g("code"),
    cta: { id: g("cta_id"), en: g("cta_en") },
  };
  await savePromo(await getDb(), p);
  revalidatePath("/admin/toko");
  revalidatePath("/");
  return { ok: p.enabled ? "Pop-up saved and shown to new visitors." : "Pop-up saved (turned off)." };
}

export async function saveDiscountAction(_: SimpleState, fd: FormData): Promise<SimpleState> {
  await requireAdmin();
  try {
    const max = String(fd.get("maxUses") ?? "").trim();
    const code = await saveDiscount(await getDb(), {
      code: String(fd.get("code") ?? ""),
      percent: Number(fd.get("percent")),
      maxUses: max ? Number(max) : null,
      expiresOn: String(fd.get("expiresOn") ?? "") || null,
    });
    revalidatePath("/admin/toko");
    return { ok: `Code ${code} saved.` };
  } catch (e) {
    return { error: e instanceof AppError ? e.text("en") : "Could not save the code." };
  }
}

export async function discountToggleAction(fd: FormData) {
  await requireAdmin();
  const code = String(fd.get("code") ?? "");
  const op = String(fd.get("op") ?? "");
  const db = await getDb();
  if (op === "delete") await deleteDiscount(db, code);
  else await setDiscountActive(db, code, op === "on");
  revalidatePath("/admin/toko");
}

export async function resendEmailAction(_: SimpleState, fd: FormData): Promise<SimpleState> {
  await requireAdmin();
  const id = String(fd.get("checkoutId") ?? "");
  const db = await getDb();
  const co = await getCheckout(db, id);
  if (!co) return { error: "Order not found." };
  const r = await sendAccessEmail(db, id);
  if (co.event_id) revalidatePath(`/admin/pesanan/${co.event_id}`);
  return r.ok ? { ok: `Email sent to ${co.email}.` } : { error: `Email failed: ${r.error}` };
}
