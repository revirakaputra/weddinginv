import { randomUUID } from "crypto";
import Link from "next/link";
import { getDb } from "@/lib/db";
import { listPackages } from "@/lib/services";
import NewOrderForm from "./NewOrderForm";
import { packageName } from "@/lib/format";
import { packageDescriptionEn } from "@/components/admin/Badges";

export const metadata = { title: "New order — Seller Area" };

export default async function NewOrderPage() {
  const packages = (await listPackages(await getDb())).map((p) => ({ code: p.code, name: packageName(p.code, "en"), description: packageDescriptionEn(p.code), price: p.price_idr, quota: p.default_quota, days: p.default_active_days_after_event }));
  return (
    <div className="mx-auto max-w-2xl">
      <Link href="/admin" className="text-sm text-olive-700 hover:underline">← Back to orders</Link>
      <h1 className="mt-2 text-2xl font-bold text-ink">New order</h1>
      <p className="text-sm text-stone-600">Payment is handled outside the app. Mark it as paid from the order details page.</p>
      <NewOrderForm packages={packages} idem={randomUUID()} />
    </div>
  );
}
