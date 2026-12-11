import { getDb } from "@/lib/db";
import { listPackages } from "@/lib/services";
import PackageForm from "./PackageForm";

export const metadata = { title: "Paket & harga — Area Penjual" };

export default async function PackagesPage() {
  const pkgs = await listPackages(await getDb());
  return (
    <div className="space-y-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-olive-600">Area Penjual</p>
        <h1 className="text-2xl font-bold text-ink">Paket &amp; harga</h1>
        <p className="text-sm text-stone-600">Harga hanya tampil di dashboard penjual, tidak pernah di halaman tamu. Perubahan berlaku untuk pesanan baru.</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {pkgs.map((p) => (
          <section key={p.code} className="card p-5">
            <h2 className="font-bold">{p.name}</h2>
            <p className="mb-4 text-sm text-stone-600">{p.description}</p>
            <PackageForm code={p.code} price={p.price_idr} quota={p.default_quota} />
          </section>
        ))}
      </div>
    </div>
  );
}
