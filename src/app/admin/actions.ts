"use server";

import { revalidatePath } from "next/cache";
import { deleteEvent } from "@/lib/deleteEvent";
import { deleteObject } from "@/lib/storage";
import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { AppError, createAccessLink, createOrder, getEvent, getUserByEmail, updateOrderConfig, updatePackage } from "@/lib/services";
import { appUrl } from "@/lib/util";
import { redirect } from "next/navigation";
import { saveDesign, saveStorefront } from "@/lib/catalog";
import { deleteDiscount, getCheckout, savePromo, saveDiscount, sendAccessEmail, resetClientAccess, setDiscountActive, type Promo } from "@/lib/store";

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
      theme: values.theme || undefined,
      paid: true,
      external: {
        channel: values.channel ?? "", date: values.paidDate ?? "",
        amount: values.amount ?? "", fee: values.platformFee ?? "",
      },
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
      theme: fd.has("theme") ? String(fd.get("theme")) : undefined,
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
  if (fd.get("reset") === "1") {
    const reset = await resetClientAccess(db, id);
    if (!reset.ok) return { error: reset.error === "not_client" ? "This email belongs to a seller account and cannot be reset here." : "Could not reset this account." };
  }
  const r = await sendAccessEmail(db, id);
  if (co.event_id) revalidatePath(`/admin/pesanan/${co.event_id}`);
  return r.ok ? { ok: `Email sent to ${co.email}.` } : { error: `Email failed: ${r.error}` };
}

// ---------- Etalase: desain & pengaturan ----------
function revalidateStore(slug?: string) {
  revalidatePath("/");
  revalidatePath("/desain");
  if (slug) revalidatePath(`/desain/${slug}`);
  revalidatePath("/admin/desain");
}

export async function saveDesignAction(_: SimpleState, fd: FormData): Promise<SimpleState> {
  await requireAdmin();
  const g = (k: string) => String(fd.get(k) ?? "");
  const isNew = g("isNew") === "1";
  let slug: string;
  try {
    slug = await saveDesign(await getDb(), {
      slug: g("slug"), theme: g("theme"), nameId: g("name_id"), nameEn: g("name_en"), descId: g("desc_id"), descEn: g("desc_en"),
      category: g("category"), colors: g("colors"), packages: fd.getAll("packages").map(String), thumbnail: g("thumbnail"),
      gallery: g("gallery"), demoUrl: g("demo_url"), featured: fd.get("featured") === "on", published: fd.get("published") === "on",
      sortOrder: Number(g("sort_order") || "100"),
    }, isNew);
  } catch (e) {
    return { error: e instanceof AppError ? e.text("en") : "Could not save the design." };
  }
  revalidateStore(slug);
  if (isNew) redirect(`/admin/desain/${slug}?baru=1`);
  return { ok: "Design saved." };
}

export async function quickDesignAction(fd: FormData) {
  await requireAdmin();
  const slug = String(fd.get("slug") ?? "");
  const op = String(fd.get("op") ?? "");
  const db = await getDb();
  if (op === "publish") await db.run("UPDATE designs SET published = 1, published_at = COALESCE(published_at, ?) WHERE slug = ?", new Date().toISOString(), slug);
  if (op === "unpublish") await db.run("UPDATE designs SET published = 0 WHERE slug = ?", slug);
  if (op === "feature") await db.run("UPDATE designs SET featured = 1 - featured WHERE slug = ?", slug);
  revalidateStore(slug);
}

export async function saveStorefrontAction(_: SimpleState, fd: FormData): Promise<SimpleState> {
  await requireAdmin();
  const g = (k: string) => String(fd.get(k) ?? "");
  const pair = (k: string) => ({ id: g(`${k}_id`), en: g(`${k}_en`) });
  const n = Math.min(8, Number(g("bcount")) || 0);
  const banners = [];
  for (let i = 0; i < n; i++) {
    if (fd.get(`b${i}_remove`) === "on") continue;
    banners.push({
      label: pair(`b${i}_label`), title: pair(`b${i}_title`), body: pair(`b${i}_body`), cta: pair(`b${i}_cta`), ctaUrl: g(`b${i}_ctaUrl`),
      cta2: pair(`b${i}_cta2`), cta2Url: g(`b${i}_cta2Url`), design: g(`b${i}_design`), image: g(`b${i}_image`),
    });
  }
  await saveStorefront(await getDb(), {
    announcement: { enabled: fd.get("ann_enabled") === "on", text: pair("ann_text"), link: g("ann_link"), linkLabel: pair("ann_linkLabel") },
    banners,
    support: { whatsapp: g("whatsapp"), email: g("support_email"), instagram: g("instagram"), tiktok: g("tiktok") },
    about: pair("about"),
    privacy: pair("privacy"),
    terms: pair("terms"),
  });
  revalidateStore();
  revalidatePath("/admin/toko");
  return { ok: "Storefront saved. Invalid links (not starting with / or https://) were removed." };
}

export async function deleteEventAction(eventId: string, _previous: string) {
  await requireAdmin();
  try {
    const files = await deleteEvent(await getDb(), eventId);
    await Promise.all(files.map(path => deleteObject(path).catch(() => {
      console.error("Event media cleanup failed", eventId);
    })));
  } catch {
    return "Could not delete this event. Please try again.";
  }
  revalidatePath("/admin");
  revalidatePath("/admin/chat");
  revalidatePath("/dashboard");
  return "";
}
