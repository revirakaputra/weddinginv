import { cookies } from "next/headers";
import { isLocale, type Locale } from "./format";

/** Bahasa toko: cookie "bahasa" (dipilih lewat tombol ID/EN), default Indonesia. */
export async function storeLocale(): Promise<Locale> {
  const v = (await cookies()).get("bahasa")?.value;
  return isLocale(v) ? v : "id";
}
