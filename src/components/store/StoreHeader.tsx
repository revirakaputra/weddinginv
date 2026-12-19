import Link from "next/link";
import type { Locale } from "@/lib/format";
import { STORE } from "@/lib/i18n/store";
import { SF } from "@/lib/i18n/storefront";
import { currentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getStorefront } from "@/lib/catalog";
import LangSwitch from "./LangSwitch";
import AnnouncementBar from "./AnnouncementBar";
import Icon from "./Icon";

/** Bar pengumuman + navigasi sticky. Di HP memakai menu hamburger (<details>, tanpa JavaScript). */
export default async function StoreHeader({ locale }: { locale: Locale }) {
  const t = SF[locale];
  const [user, sf] = await Promise.all([currentUser(), getDb().then(getStorefront)]);
  const account = user ? { href: user.role === "admin" ? "/admin" : "/dashboard", label: t.nav.dashboard } : { href: "/masuk", label: STORE[locale].signIn };
  const links = [
    ["/", t.nav.home],
    ["/desain", t.nav.all],
    ["/#koleksi", t.nav.collections],
    ["/#paket", t.nav.packages],
    ["/#faq", t.nav.faq],
  ];
  return (
    <>
      <AnnouncementBar sf={sf} locale={locale} />
      <header className="sticky top-0 z-40 border-b sf-rule bg-[#f8f1e2]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3">
          <details className="group lg:hidden">
            <summary className="flex h-10 w-10 cursor-pointer list-none items-center justify-center rounded-full text-olive-800 hover:bg-olive-50 [&::-webkit-details-marker]:hidden" aria-label={t.nav.menu}>
              <Icon name="menu" className="h-6 w-6 group-open:hidden" />
              <Icon name="close" className="hidden h-6 w-6 group-open:block" />
            </summary>
            <nav aria-label={t.nav.menu} className="absolute inset-x-0 top-full z-50 border-y sf-rule bg-[#f8f1e2] px-4 py-3 shadow-[0_18px_30px_-20px_rgba(47,42,34,0.5)]">
              <ul className="space-y-1">
                {links.map(([href, label]) => (
                  <li key={href}><a href={href} className="block rounded-lg px-3 py-2.5 font-medium text-ink hover:bg-olive-50">{label}</a></li>
                ))}
                <li className="pt-2"><LangSwitch locale={locale} /></li>
              </ul>
            </nav>
          </details>
          <Link href="/" className="sf-display text-2xl sm:text-[1.75rem]">{STORE[locale].brand}</Link>
          <nav aria-label="Menu" className="ml-6 hidden lg:block">
            <ul className="flex gap-7 text-sm font-medium text-stone-700">
              {links.map(([href, label]) => <li key={href}><a href={href} className="hover:text-olive-800 hover:underline">{label}</a></li>)}
            </ul>
          </nav>
          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            <Link href="/desain?fokus=1" aria-label={t.nav.search} className="flex h-10 w-10 items-center justify-center rounded-full text-olive-800 hover:bg-olive-50"><Icon name="search" /></Link>
            <div className="hidden sm:block"><LangSwitch locale={locale} /></div>
            <Link href={account.href} className="flex items-center gap-1.5 rounded-[3px] border border-olive-800/30 px-3 py-1.5 text-sm font-semibold text-olive-800 hover:border-olive-800">
              <Icon name="user" className="h-4 w-4" /><span>{account.label}</span>
            </Link>
          </div>
        </div>
      </header>
    </>
  );
}
