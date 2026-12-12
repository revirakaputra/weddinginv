import { pick, type Storefront } from "@/lib/catalog";
import type { Locale } from "@/lib/format";
import { SF } from "@/lib/i18n/storefront";

export const supportHref = (s: Storefront["support"]) =>
  s.whatsapp ? `https://wa.me/${s.whatsapp}` : s.email ? `mailto:${s.email}` : "";

/** Tampil hanya bila penjual mengaktifkan pengumuman. */
export default function AnnouncementBar({ sf, locale }: { sf: Storefront; locale: Locale }) {
  const a = sf.announcement;
  const text = pick(a.text, locale);
  if (!a.enabled || !text) return null;
  const help = supportHref(sf.support);
  return (
    <div className="bg-olive-800 text-ivory-50">
      <div className="mx-auto flex max-w-7xl items-center justify-center gap-x-4 gap-y-1 px-4 py-2 text-center text-xs sm:justify-between sm:text-sm">
        <p className="flex-1">
          {text}
          {a.link && <> <a href={a.link} className="ml-1 font-semibold underline underline-offset-2">{pick(a.linkLabel, locale) || "→"}</a></>}
        </p>
        {help && <a href={help} target="_blank" rel="noopener noreferrer" className="hidden shrink-0 underline underline-offset-2 sm:block">{SF[locale].support}</a>}
      </div>
    </div>
  );
}
