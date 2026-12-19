import Link from "next/link";
import type { Locale } from "@/lib/format";
import { STORE } from "@/lib/i18n/store";
import { SF } from "@/lib/i18n/storefront";
import { getDb } from "@/lib/db";
import { getStorefront, pick } from "@/lib/catalog";

export default async function StoreFooter({ locale }: { locale: Locale }) {
  const t = SF[locale];
  const sf = await getStorefront(await getDb());
  const s = sf.support;
  const contact = [
    s.whatsapp && { href: `https://wa.me/${s.whatsapp}`, label: `WhatsApp +${s.whatsapp}` },
    s.email && { href: `mailto:${s.email}`, label: s.email },
    s.instagram && { href: `https://instagram.com/${s.instagram}`, label: `Instagram @${s.instagram}` },
    s.tiktok && { href: `https://www.tiktok.com/@${s.tiktok}`, label: `TikTok @${s.tiktok}` },
  ].filter(Boolean) as { href: string; label: string }[];
  const legal = [pick(sf.privacy, locale) && ["/kebijakan-privasi", t.footer.privacy], pick(sf.terms, locale) && ["/syarat", t.footer.terms]].filter(Boolean) as string[][];
  return (
    <footer className="mt-24 border-t sf-rule">
      <div className="mx-auto grid max-w-7xl gap-8 px-5 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="sf-display text-3xl">{STORE[locale].brand}</p>
          <p className="mt-3 max-w-[36ch] text-sm leading-relaxed text-stone-600">{pick(sf.about, locale) || t.footer.about}</p>
        </div>
        <nav aria-label={t.footer.shop}>
          <p className="font-semibold text-ink">{t.footer.shop}</p>
          <ul className="mt-3 space-y-2 text-sm text-stone-600">
            <li><Link href="/desain" className="hover:text-olive-800 hover:underline">{t.nav.all}</Link></li>
            <li><Link href="/#koleksi" className="hover:text-olive-800 hover:underline">{t.nav.collections}</Link></li>
            <li><Link href="/#paket" className="hover:text-olive-800 hover:underline">{t.nav.packages}</Link></li>
          </ul>
        </nav>
        <nav aria-label={t.footer.help}>
          <p className="font-semibold text-ink">{t.footer.help}</p>
          <ul className="mt-3 space-y-2 text-sm text-stone-600">
            <li><Link href="/#cara-kerja" className="hover:text-olive-800 hover:underline">{t.footer.how}</Link></li>
            <li><Link href="/#faq" className="hover:text-olive-800 hover:underline">{t.nav.faq}</Link></li>
            {legal.map(([href, label]) => <li key={href}><Link href={href} className="hover:text-olive-800 hover:underline">{label}</Link></li>)}
          </ul>
        </nav>
        {contact.length > 0 && (
          <div>
            <p className="font-semibold text-ink">{t.footer.contact}</p>
            <ul className="mt-3 space-y-2 text-sm text-stone-600">
              {contact.map((c) => <li key={c.href}><a href={c.href} target="_blank" rel="noopener noreferrer" className="break-all hover:text-olive-700">{c.label}</a></li>)}
            </ul>
          </div>
        )}
      </div>
      <div className="mx-auto max-w-7xl border-t sf-rule px-5 py-5 text-xs text-stone-600">
        © {new Date().getFullYear()} {STORE[locale].brand}. {t.footer.rights} {t.footer.payment}
      </div>
    </footer>
  );
}
