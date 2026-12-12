"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { setStoreLocaleAction } from "@/app/beli/actions";
import type { Locale } from "@/lib/format";

/** Pilihan bahasa berupa tombol (bukan pop-up). */
export default function LangSwitch({ locale }: { locale: Locale }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <div role="group" aria-label="Bahasa / Language" className="flex rounded-full border border-olive-200 p-0.5 text-xs font-semibold">
      {(["id", "en"] as const).map((l) => (
        <button
          key={l}
          type="button"
          aria-pressed={locale === l}
          disabled={pending}
          onClick={() => start(async () => { await setStoreLocaleAction(l); router.refresh(); })}
          className={`rounded-full px-3 py-1 ${locale === l ? "bg-olive-600 text-white" : "text-olive-800 hover:bg-olive-50"}`}
        >
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
