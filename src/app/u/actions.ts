"use server";

import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { guestSecret, setGuestSecret } from "@/lib/auth";
import { activate, guestSalutation, requestHelp, resolveLink, submitRsvp } from "@/lib/services";
import { normalizeWhatsapp } from "@/lib/format";
import { guestT } from "@/lib/i18n/guest";

const validToken = (t: unknown) => typeof t === "string" && /^[A-Za-z0-9_-]{20,100}$/.test(t);

/** Satu-satunya jalan untuk mengaktifkan link: tombol "Buka Undangan" (POST). */
export async function openInvitationAction(formData: FormData) {
  const token = formData.get("token");
  if (!validToken(token)) redirect("/u/tidak-berlaku");
  const t = token as string;
  const r = await resolveLink(await getDb(), t);
  if (!r) redirect(`/u/${t}`);
  const existing = await guestSecret(r.inv.id);
  const res = await activate(await getDb(), t, existing);
  if (res.ok && res.secret) await setGuestSecret(res.invitationId, res.secret);
  redirect(`/u/${t}`);
}

export type RsvpResult = { ok: true; rsvp: "hadir" | "tidak"; already: boolean } | { ok: false; message: string; reason: string };

export async function rsvpAction(token: string, choice: "hadir" | "tidak"): Promise<RsvpResult> {
  if (!validToken(token) || (choice !== "hadir" && choice !== "tidak")) return { ok: false, reason: "invalid", message: "Permintaan tidak valid. / Invalid request." };
  const r = await resolveLink(await getDb(), token);
  if (!r) return { ok: false, reason: "invalid", message: "Link undangan ini sudah tidak berlaku. / This invitation link is no longer valid." };
  const secret = await guestSecret(r.inv.id);
  const res = await submitRsvp(await getDb(), token, secret, choice);
  if (res.ok) return res;
  return { ok: false, reason: res.reason, message: guestT(r.event.invitation_locale).err[res.reason] };
}

/** Mencatat permintaan reset lalu membuka WhatsApp pengirim (bila ada). Tidak mereset akses. */
export async function requestHelpAction(formData: FormData) {
  const token = formData.get("token");
  if (!validToken(token)) redirect("/u/tidak-berlaku");
  const r = await requestHelp(await getDb(), token as string);
  if (!r) redirect(`/u/${token}`);
  const wa = normalizeWhatsapp(r.event.help_whatsapp);
  if (wa) {
    const l = r.event.invitation_locale;
    const text = guestT(l).helpWa(guestSalutation(r.inv, l), r.event.couple_label);
    redirect(`https://wa.me/${wa}?text=${encodeURIComponent(text)}`);
  }
  redirect(`/u/${token}?bantuan=1`);
}
