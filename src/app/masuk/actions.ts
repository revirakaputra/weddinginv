"use server";

import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { clearSessionCookie, currentUser, sessionToken, startSession } from "@/lib/auth";
import { consumeAccessLink, deleteAuthSession, getUserByEmail, setPassword } from "@/lib/services";
import { verifyPassword } from "@/lib/util";
import { dashT } from "@/lib/i18n/dash";

export type FormState = { error?: string; ok?: string } | null;

const attempts = new Map<string, { n: number; t: number }>();

export async function loginAction(_: FormState, fd: FormData): Promise<FormState> {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const password = String(fd.get("password") ?? "");
  const next = String(fd.get("ke") ?? "");
  if (!email || !password) return { error: "Isi email dan kata sandi." };
  const a = attempts.get(email);
  if (a && a.n >= 8 && Date.now() - a.t < 10 * 60000) return { error: "Terlalu banyak percobaan. Coba lagi 10 menit lagi." };
  const user = await getUserByEmail(await getDb(), email);
  if (!user || !verifyPassword(password, user.password_hash)) {
    attempts.set(email, { n: (a?.n ?? 0) + 1, t: Date.now() });
    return { error: user && !user.password_hash ? "Akun ini belum memiliki kata sandi. Gunakan link akses dari penjual." : "Email atau kata sandi salah." };
  }
  attempts.delete(email);
  await startSession(user.id);
  const home = user.role === "admin" ? "/admin" : "/dashboard";
  redirect(next.startsWith(home) ? next : home);
}

export async function consumeLinkAction(fd: FormData) {
  const token = String(fd.get("token") ?? "");
  const userId = await consumeAccessLink(await getDb(), token);
  if (!userId) redirect(`/masuk/${encodeURIComponent(token)}?gagal=1`);
  await startSession(userId);
  redirect("/dashboard/akun?baru=1");
}

export async function setPasswordAction(_: FormState, fd: FormData): Promise<FormState> {
  const u = await currentUser();
  if (!u) return { error: "Sesi berakhir. Silakan masuk kembali. / Your session has ended. Please log in again." };
  const t = dashT(u.locale ?? "id");
  const p1 = String(fd.get("password") ?? "");
  const p2 = String(fd.get("password2") ?? "");
  if (p1.length < 8) return { error: t.msg.pwMin };
  if (p1 !== p2) return { error: t.msg.pwMismatch };
  await setPassword(await getDb(), u.id, p1);
  redirect(u.role === "admin" ? "/admin" : "/dashboard");
}

export async function logoutAction() {
  const t = await sessionToken();
  if (t) await deleteAuthSession(await getDb(), t);
  await clearSessionCookie();
  redirect("/masuk");
}
