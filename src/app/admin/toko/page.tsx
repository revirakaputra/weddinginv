import { getDb } from "@/lib/db";
import { listPackages } from "@/lib/services";
import { getPromo, listDiscounts } from "@/lib/store";
import { packageName, formatTanggal } from "@/lib/format";
import { packageDescriptionEn } from "@/components/admin/Badges";
import { midtransConfigured, midtransSandbox } from "@/lib/midtrans";
import { emailProvider } from "@/lib/email";
import { discountToggleAction } from "../actions";
import PackageForm from "../paket/PackageForm";
import { DiscountForm, PromoForm } from "./Forms";
import StorefrontForm from "./StorefrontForm";
import { allDesignRows, getStorefront } from "@/lib/catalog";

export const metadata = { title: "Store & promo — Seller Area" };

export default async function StorePage() {
  const db = await getDb();
  const [pkgs, promo, codes, sf, designRows] = await Promise.all([listPackages(db), getPromo(db), listDiscounts(db), getStorefront(db), allDesignRows(db)]);
  const pay = midtransConfigured();
  const mail = emailProvider();
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-olive-600">Seller Area</p>
        <h1 className="text-2xl font-bold text-ink">Store &amp; promo</h1>
        <p className="text-sm text-stone-600">Everything shown on the public store page: prices, opening pop-up and discount codes.</p>
      </div>

      <section className="card grid gap-3 p-5 sm:grid-cols-2" aria-label="Integrations">
        <div>
          <p className="text-xs text-stone-500">Payments (Midtrans)</p>
          <p className={`font-semibold ${pay ? "text-olive-700" : "text-amber-700"}`}>{pay ? (midtransSandbox() ? "Connected — sandbox (test)" : "Connected — production") : "Not connected"}</p>
          {!pay && <p className="hint">Add MIDTRANS_SERVER_KEY in the Cloudflare Worker settings (Variables and Secrets).</p>}
        </div>
        <div>
          <p className="text-xs text-stone-500">Access emails</p>
          <p className={`font-semibold ${mail ? "text-olive-700" : "text-amber-700"}`}>{mail === "gmail" ? "Connected — Gmail" : mail === "resend" ? "Connected — Resend" : "Not connected"}</p>
          {!mail && <p className="hint">Add SMTP_USER and SMTP_PASS (Gmail App Password), or RESEND_API_KEY and EMAIL_FROM, in the Cloudflare Worker settings (Variables and Secrets).</p>}
          {mail === "resend" && <p className="hint">Resend without a verified domain only delivers to your own Resend account email.</p>}
        </div>
      </section>

      <section className="card p-5" aria-labelledby="sf-h">
        <h2 id="sf-h" className="font-bold text-ink">Storefront</h2>
        <p className="mb-4 text-sm text-stone-600">Announcement bar, hero banners, contacts and legal pages. Designs are managed on the Designs page.</p>
        <StorefrontForm sf={sf} designs={designRows.filter((d) => d.published).map((d) => ({ slug: d.slug, name: d.name_en || d.name_id }))} />
      </section>

      <section className="card p-5" aria-labelledby="promo-h">
        <h2 id="promo-h" className="font-bold text-ink">Opening pop-up</h2>
        <p className="mb-4 text-sm text-stone-600">Shown once per browser session when a visitor opens the store.</p>
        <PromoForm promo={promo} />
      </section>

      <section className="card p-5" aria-labelledby="codes-h">
        <h2 id="codes-h" className="font-bold text-ink">Discount codes</h2>
        <p className="mb-4 text-sm text-stone-600">Buyers enter the code at checkout. Saving an existing code updates it.</p>
        <DiscountForm />
        {codes.length > 0 && (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-stone-500">
                <tr><th className="py-2 pr-3">Code</th><th className="py-2 pr-3">Discount</th><th className="py-2 pr-3">Used</th><th className="py-2 pr-3">Valid until</th><th className="py-2 pr-3">Status</th><th className="py-2"><span className="sr-only">Actions</span></th></tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {codes.map((c) => (
                  <tr key={c.code}>
                    <td className="py-2 pr-3 font-mono font-semibold">{c.code}</td>
                    <td className="py-2 pr-3">{c.percent}%</td>
                    <td className="py-2 pr-3 tabular-nums">{c.used_count}{c.max_uses ? ` / ${c.max_uses}` : ""}</td>
                    <td className="py-2 pr-3">{c.expires_on ? formatTanggal(c.expires_on, false, "en") : "No limit"}</td>
                    <td className="py-2 pr-3">{c.active ? <span className="badge bg-olive-100 text-olive-800">Active</span> : <span className="badge bg-stone-100 text-stone-600">Off</span>}</td>
                    <td className="py-2 text-right">
                      <form action={discountToggleAction} className="inline-flex gap-1">
                        <input type="hidden" name="code" value={c.code} />
                        <button name="op" value={c.active ? "off" : "on"} className="btn-secondary btn-sm">{c.active ? "Turn off" : "Turn on"}</button>
                        {c.used_count === 0 && <button name="op" value="delete" className="btn-danger btn-sm">Delete</button>}
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section aria-labelledby="price-h">
        <h2 id="price-h" className="mb-3 font-bold text-ink">Package prices</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {pkgs.map((p) => (
            <div key={p.code} className="card p-5">
              <h3 className="font-bold">{packageName(p.code, "en")}</h3>
              <p className="mb-4 text-sm text-stone-600">{packageDescriptionEn(p.code)}</p>
              <PackageForm code={p.code} price={p.price_idr} quota={p.default_quota} />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
