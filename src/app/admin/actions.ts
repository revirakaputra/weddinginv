"use server";

import { revalidatePath } from "next/cache";
import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { AppError, createAccessLink, createOrder, getEvent, getUserByEmail, updateOrderConfig, updatePackage } from "@/lib/services";
import { appUrl } from "@/lib/util";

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
    if (e instanceof AppError) return { error: e.message, values };
    console.error("createOrder gagal", e instanceof Error ? e.message : e);
    return { error: "Pesanan gagal disimpan dan tidak ada data yang tercatat. Periksa isian lalu tekan Simpan lagi.", values };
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
      paymentStatus: String(fd.get("payment")),
    });
    revalidatePath(`/admin/pesanan/${id}`);
    revalidatePath("/admin");
    return { ok: "Perubahan tersimpan dan langsung berlaku untuk client serta halaman tamu." };
  } catch (e) {
    if (e instanceof AppError) return { error: e.message };
    return { error: "Perubahan gagal disimpan. Coba lagi." };
  }
}

export async function newAccessLinkAction(_: SimpleState, fd: FormData): Promise<SimpleState> {
  await requireAdmin();
  const ev = await getEvent(await getDb(), String(fd.get("eventId")));
  if (!ev) return { error: "Pesanan tidak ditemukan." };
  const token = await createAccessLink(await getDb(), ev.owner_user_id);
  return { ok: "Link akses baru dibuat (berlaku 7 hari, sekali pakai).", url: `${appUrl()}/masuk/${token}` };
}

export async function updatePackageAction(_: SimpleState, fd: FormData): Promise<SimpleState> {
  await requireAdmin();
  try {
    await updatePackage(await getDb(), String(fd.get("code")), Number(fd.get("price")), Number(fd.get("quota")));
    revalidatePath("/admin/paket");
    return { ok: "Konfigurasi paket tersimpan. Harga baru berlaku untuk pesanan berikutnya." };
  } catch (e) {
    return { error: e instanceof AppError ? e.message : "Gagal menyimpan." };
  }
}
