"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useDash } from "./Locale";

const ITEMS = [
  { href: "/dashboard", k: "event" as const, icon: "M4 7h16M4 12h16M4 17h10" },
  { href: "/dashboard/tamu", k: "guests" as const, icon: "M16 11a4 4 0 1 0-8 0 4 4 0 0 0 8 0zM4 21a8 8 0 0 1 16 0" },
  { href: "/dashboard/pratinjau", k: "preview" as const, icon: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6z" },
];

export default function DashNav({ variant }: { variant: "top" | "bottom" }) {
  const path = usePathname();
  const t = useDash();
  const active = (h: string) => (h === "/dashboard" ? path === h : path.startsWith(h));
  if (variant === "top") {
    return (
      <nav aria-label={t.nav.menu} className="hidden gap-1 md:flex">
        {ITEMS.map((i) => (
          <Link key={i.href} href={i.href} aria-current={active(i.href) ? "page" : undefined}
            className={`rounded-lg px-3 py-2 text-sm font-medium ${active(i.href) ? "bg-olive-100 text-olive-800" : "text-stone-600 hover:bg-stone-100"}`}>
            {t.nav[i.k]}
          </Link>
        ))}
      </nav>
    );
  }
  return (
    <nav aria-label={t.nav.menu} className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-3 border-t border-ivory-200 bg-white md:hidden">
      {ITEMS.map((i) => (
        <Link key={i.href} href={i.href} aria-current={active(i.href) ? "page" : undefined}
          className={`flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${active(i.href) ? "text-olive-700" : "text-stone-500"}`}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden><path d={i.icon} /></svg>
          {t.nav[i.k]}
        </Link>
      ))}
    </nav>
  );
}
