import Link from "next/link";
import { getDb } from "@/lib/db";
import { allDesignRows, categoryLabel } from "@/lib/catalog";
import { quickDesignAction } from "../actions";

export const metadata = { title: "Designs — Seller Area" };

export default async function DesignsAdmin() {
  const rows = await allDesignRows(await getDb());
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-olive-600">Seller Area</p>
          <h1 className="text-2xl font-bold text-ink">Designs</h1>
          <p className="text-sm text-stone-600">Published designs appear in the store automatically. Drafts stay hidden.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/desain/baru" className="btn-secondary">+ New design</Link>
          <Link href="/admin/desain/studio" className="btn-primary">Studio Desain</Link>
        </div>
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[40rem] text-left text-sm">
          <thead className="bg-stone-100 text-xs uppercase tracking-wide text-stone-500">
            <tr><th className="px-4 py-3">Order</th><th className="px-4 py-3">Design</th><th className="px-4 py-3">Collection</th><th className="px-4 py-3">Packages</th><th className="px-4 py-3">Status</th><th className="px-4 py-3"><span className="sr-only">Actions</span></th></tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {rows.map((r) => (
              <tr key={r.slug}>
                <td className="px-4 py-3 tabular-nums text-stone-500">{r.sort_order}</td>
                <td className="px-4 py-3"><p className="font-semibold text-ink">{r.name_en || r.name_id}</p><p className="font-mono text-xs text-stone-500">/{r.slug} · template {r.theme}</p></td>
                <td className="px-4 py-3">{categoryLabel(r.category, "en")}</td>
                <td className="px-4 py-3">{r.packages.replace("klasik", "Classic").replace("potret", "Portrait").replace(",", ", ")}</td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1">
                    {r.published ? <span className="badge bg-olive-100 text-olive-800">Published</span> : <span className="badge bg-stone-100 text-stone-600">Draft</span>}
                    {!!r.featured && <span className="badge bg-gold-300/50 text-gold-700">Featured</span>}
                  </div>
                </td>
                <td className="px-4 py-3 text-right">
                  <form action={quickDesignAction} className="inline-flex flex-wrap justify-end gap-1">
                    <input type="hidden" name="slug" value={r.slug} />
                    <button name="op" value={r.published ? "unpublish" : "publish"} className="btn-secondary btn-sm">{r.published ? "Unpublish" : "Publish"}</button>
                    <button name="op" value="feature" className="btn-secondary btn-sm">{r.featured ? "Unfeature" : "Feature"}</button>
                    <Link href={`/admin/desain/${r.slug}`} className="btn-primary btn-sm">{r.style ? "Details" : "Edit"}</Link>
                    {!!r.published && <Link href={`/admin/desain/${r.slug}/video`} className="btn-secondary btn-sm">Buat video</Link>}
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
