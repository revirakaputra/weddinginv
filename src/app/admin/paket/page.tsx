import { getDb } from "@/lib/db";
import { listPackages } from "@/lib/services";
import PackageForm from "./PackageForm";
import { packageName } from "@/lib/format";
import { packageDescriptionEn } from "@/components/admin/Badges";

export const metadata = { title: "Packages & pricing — Seller Area" };

export default async function PackagesPage() {
  const pkgs = await listPackages(await getDb());
  return (
    <div className="space-y-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-olive-600">Seller Area</p>
        <h1 className="text-2xl font-bold text-ink">Packages &amp; pricing</h1>
        <p className="text-sm text-stone-600">Prices are shown only in the seller dashboard, never on guest pages. Changes apply to new orders.</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {pkgs.map((p) => (
          <section key={p.code} className="card p-5">
            <h2 className="font-bold">{packageName(p.code, "en")}</h2>
            <p className="mb-4 text-sm text-stone-600">{packageDescriptionEn(p.code)}</p>
            <PackageForm code={p.code} price={p.price_idr} quota={p.default_quota} />
          </section>
        ))}
      </div>
    </div>
  );
}
