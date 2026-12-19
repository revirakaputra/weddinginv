"use client";

import Link from "next/link";
import { useState } from "react";
import { formatRupiah, type Locale } from "@/lib/format";
import { SF } from "@/lib/i18n/storefront";
import { STORE } from "@/lib/i18n/store";
import Icon from "./Icon";

type Pkg = { code: "klasik" | "potret"; price: number; photo: boolean; quota: number; days: number };

/** Pilih paket: harga & isi paket berubah langsung, lalu lanjut ke checkout yang sudah ada. */
export default function PackagePicker(p: { locale: Locale; design: string; demo: string; initial: Pkg["code"]; code: string; packages: Pkg[] }) {
  const t = SF[p.locale];
  const [sel, setSel] = useState<Pkg["code"]>(p.initial);
  const pkg = p.packages.find((x) => x.code === sel) ?? p.packages[0];
  const order = `/beli?desain=${p.design}&paket=${pkg.code}${p.code ? `&kode=${encodeURIComponent(p.code)}` : ""}`;
  const demo = p.demo.includes("/pratinjau") ? `${p.demo}?paket=${pkg.code}` : p.demo;
  return (
    <div className="mt-6">
      <fieldset>
        <legend className="mb-3 font-semibold text-ink">{t.detail.packages}</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {p.packages.map((x) => (
            <label key={x.code} className={`flex cursor-pointer flex-col rounded-[1.5rem] p-5 transition ${sel === x.code ? "bg-white shadow-[var(--sf-shadow)] ring-2 ring-olive-800" : "bg-white/50 ring-1 ring-olive-800/10 hover:bg-white/80"}`}>
              <span className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 font-semibold text-ink">
                  <input type="radio" name="paket" value={x.code} checked={sel === x.code} onChange={() => setSel(x.code)} className="h-4 w-4 accent-olive-700" />
                  {t.pkgBanner[x.code].title}
                </span>
                <span className="font-semibold tabular-nums text-ink">{formatRupiah(x.price)}</span>
              </span>
              <span className="mt-1 text-xs text-stone-600">{x.photo ? t.detail.photoYes : t.detail.photoNo}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-6 rounded-[1.5rem] bg-white/50 p-5">
        <p className="text-sm font-semibold text-ink">{t.detail.included} — {STORE[p.locale].packages[pkg.code].name}</p>
        <ul className="mt-2 grid gap-1.5 text-sm text-stone-700 sm:grid-cols-2">
          {pkg.photo && <li className="flex gap-2"><Icon name="check" className="h-4 w-4 shrink-0 text-olive-700" />{t.compare.photo}</li>}
          <li className="flex gap-2"><Icon name="check" className="h-4 w-4 shrink-0 text-olive-700" />{pkg.quota} × {t.compare.quota.toLowerCase()}</li>
          <li className="flex gap-2"><Icon name="check" className="h-4 w-4 shrink-0 text-olive-700" />{t.compare.activeVal(pkg.days)}</li>
          {t.compare.common.map((f) => <li key={f} className="flex gap-2"><Icon name="check" className="h-4 w-4 shrink-0 text-olive-700" />{f}</li>)}
        </ul>
      </div>

      <div className="sticky bottom-0 z-10 -mx-4 mt-5 flex items-center gap-3 bg-[#f8f1e2]/95 px-4 py-3 shadow-[0_-12px_30px_-22px_rgba(74,52,30,0.5)] backdrop-blur-sm sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:p-0">
        <p className="text-2xl font-bold text-ink sm:hidden">{formatRupiah(pkg.price)}</p>
        <a href={demo} className="btn-line ml-auto sm:ml-0"><Icon name="expand" className="h-4 w-4" /><span className="hidden sm:inline">{t.detail.fullscreen}</span></a>
        <Link href={order} className="btn-ink flex-1 text-base sm:flex-none">{t.detail.order} · {formatRupiah(pkg.price)}</Link>
      </div>
    </div>
  );
}
