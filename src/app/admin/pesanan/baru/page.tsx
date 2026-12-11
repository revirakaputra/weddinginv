import { randomUUID } from "crypto";
import Link from "next/link";
import { getDb } from "@/lib/db";
import { listPackages } from "@/lib/services";
import NewOrderForm from "./NewOrderForm";

export const metadata = { title: "Buat pesanan — Area Penjual" };

export default async function NewOrderPage() {
  const packages = (await listPackages(await getDb())).map((p) => ({ code: p.code, name: p.name, description: p.description, price: p.price_idr, quota: p.default_quota, days: p.default_active_days_after_event }));
  return (
    <div className="mx-auto max-w-2xl">
      <Link href="/admin" className="text-sm text-olive-700 hover:underline">← Kembali ke pesanan</Link>
      <h1 className="mt-2 text-2xl font-bold text-ink">Buat pesanan</h1>
      <p className="text-sm text-stone-600">Pembayaran dilakukan di luar aplikasi. Tandai lunas dari halaman detail pesanan.</p>
      <NewOrderForm packages={packages} idem={randomUUID()} />
    </div>
  );
}
