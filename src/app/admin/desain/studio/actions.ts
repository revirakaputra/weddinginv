"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { approveCandidate, generateCandidate, rejectCandidate } from "@/lib/designStudio";

const studio = "/admin/desain/studio";
const feedback = (form: FormData) => String(form.get("feedback") ?? "").slice(0, 600);

export async function generateCandidateAction(form: FormData) {
  await requireAdmin();
  const id = await generateCandidate(await getDb(), feedback(form));
  redirect(id ? `${studio}/${id}` : studio);
}

export async function reviewCandidateAction(form: FormData) {
  const admin = await requireAdmin();
  const id = String(form.get("id") ?? "");
  if (!/^[a-f0-9-]{36}$/.test(id)) redirect(studio);
  const db = await getDb();
  const operation = form.get("operation");
  if (operation === "approve") {
    const slug = await approveCandidate(db, id, admin.id);
    if (slug) {
      revalidatePath("/");
      revalidatePath("/desain");
      revalidatePath(`/desain/${slug}`);
      revalidatePath("/admin/desain");
    }
  }
  if (operation === "reject") {
    const replacement = await rejectCandidate(db, id, admin.id, feedback(form));
    if (replacement) redirect(`${studio}/${replacement}`);
  }
  redirect(`${studio}/${id}`);
}
