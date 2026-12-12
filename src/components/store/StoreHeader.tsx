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
      <header className="sticky top-0 z-40 border-b border-gold-300/50 bg-ivory-50/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3">
          <details className="group lg:hidden">
            <summary className="flex h-10 w-10 cursor-pointer list-none items-center justify-center rounded-full text-olive-800 hover:bg-olive-50 [&::-webkit-details-marker]:hidden" aria-label={t.nav.menu}>
              <Icon name="menu" className="h-6 w-6 group-open:hidden" />
              <Icon name="close" className="hidden h-6 w-6 group-open:block" />
            </summary>
            <nav aria-label={t.nav.menu} className="absolute inset-x-0 top-full z-50 border-y border-gold-300/50 bg-ivory-50 px-4 py-3 shadow-lg">
              <ul className="space-y-1">
                {links.map(([href, label]) => (
                  <li key={href}><a href={href} className="block rounded-lg px-3 py-2.5 font-medium text-ink hover:bg-olive-50">{label}</a></li>
                ))}
                <li className="pt-2"><LangSwitch locale={locale} /></li>
              </ul>
            </nav>
          </details>
          <Link href="/" className="font-serif text-xl italic text-olive-800 sm:text-2xl">{STORE[locale].brand}</Link>
          <nav aria-label="Menu" className="ml-6 hidden lg:block">
            <ul className="flex gap-6 text-sm font-medium text-stone-700">
              {links.map(([href, label]) => <li key={href}><a href={href} className="hover:text-olive-700">{label}</a></li>)}
            </ul>
          </nav>
          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            <Link href="/desain?fokus=1" aria-label={t.nav.search} className="flex h-10 w-10 items-center justify-center rounded-full text-olive-800 hover:bg-olive-50"><Icon name="search" /></Link>
            <div className="hidden sm:block"><LangSwitch locale={locale} /></div>
            <Link href={account.href} className="flex items-center gap-1.5 rounded-full border border-olive-200 px-3 py-1.5 text-sm font-medium text-olive-800 hover:bg-olive-50">
              <Icon name="user" className="h-4 w-4" /><span>{account.label}</span>
            </Link>
          </div>
        </div>
      </header>
    </>
  );
}
