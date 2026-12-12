import Link from "next/link";
import type { Locale } from "@/lib/format";
import { STORE } from "@/lib/i18n/store";
import LangSwitch from "./LangSwitch";

export default function StoreHeader({ locale }: { locale: Locale }) {
  const t = STORE[locale];
  return (
    <header className="sticky top-0 z-30 border-b border-gold-300/50 bg-ivory-50/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
        <Link href="/" className="font-serif text-xl italic text-olive-800">{t.brand}</Link>
        <div className="ml-auto flex items-center gap-2">
          <LangSwitch locale={locale} />
          <Link href="/masuk" className="rounded-full border border-olive-200 px-4 py-1.5 text-sm font-medium text-olive-800 hover:bg-olive-50">{t.signIn}</Link>
        </div>
      </div>
    </header>
  );
}
