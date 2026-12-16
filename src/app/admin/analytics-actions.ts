"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { saveMonthlySalesCosts, validReportMonth } from "@/lib/analytics";

type SalesCostsState = { error?: string; saved?: boolean };

export async function saveSalesCostsAction(_: SalesCostsState, form: FormData): Promise<SalesCostsState> {
  await requireAdmin();
  const month = form.get("month");
  if (!validReportMonth(month)) return { error: "Choose a valid reporting month." };

  const fields = ["refunds", "fees", "operations"] as const;
  const amounts = { refunds: null, fees: null, operations: null } as Record<(typeof fields)[number], number | null>;
  for (const field of fields) {
    const input = form.get(field);
    if (input === null || typeof input !== "string") return { error: "All cost fields must be present." };
    const value = input.trim();
    if (!value) continue;
    if (!/^\d{1,12}$/.test(value)) return { error: "Enter each amount as whole rupiah, up to 12 digits." };
    amounts[field] = Number(value);
  }

  try {
    await saveMonthlySalesCosts(await getDb(), month, amounts);
  } catch (error) {
    console.error("Monthly sales costs could not be saved", error);
    return { error: "Costs could not be saved. Try again." };
  }
  revalidatePath("/admin");
  return { saved: true };
}
