"use client";

import { useState } from "react";

const dateLabel = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const count = new Intl.NumberFormat("en-US");

export default function VisitorChart({ month, values, previews, scale }: { month: string; values: number[]; previews?: number[]; scale?: number }) {
  const [active, setActive] = useState<number | null>(null);
  const [year, number] = month.split("-").map(Number);
  const length = new Date(Date.UTC(year, number, 0)).getUTCDate();
  const compact = !!previews;
  const max = Math.max(1, scale ?? 0, ...values);
  const width = compact ? 16 : Math.max(30, count.format(max).length * 8 + 10);
  return (
    <div className={compact ? "overflow-x-auto" : "overflow-x-auto pb-2"}>
      <div className="relative flex pt-10" style={{ minWidth: length * width }}>
        {previews && active !== null && (
          <span aria-hidden="true" className="pointer-events-none absolute top-1 z-10 -translate-x-1/2 whitespace-nowrap rounded-lg bg-stone-900 px-3 py-1.5 text-xs text-white shadow"
            style={{ left: "clamp(120px, " + (active + 0.5) / length * 100 + "%, calc(100% - 120px))" }}>
            {dateLabel.format(Date.UTC(year, number - 1, active + 1))} &middot; {count.format(values[active])} detail &middot; {count.format(previews[active])} preview
          </span>
        )}
        {Array.from({ length }, (_, i) => {
          const value = values[i];
          const future = i >= values.length;
          const day = dateLabel.format(Date.UTC(year, number - 1, i + 1));
          const amount = future ? "Not yet available" : previews ? value + " detail, " + previews[i] + " preview" : count.format(value) + (value === 1 ? " visitor" : " visitors");
          const height = future ? 0 : value / max * 100;
          return (
            <button type="button" key={i} disabled={future} aria-label={day + ", " + amount}
              tabIndex={i === 0 ? 0 : -1}
              className="group relative min-w-0 flex-1 rounded-md px-px text-xs tabular-nums text-stone-600 hover:enabled:bg-olive-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-olive-700 disabled:text-stone-400"
              onPointerEnter={e => { if (e.pointerType === "mouse" && !future) setActive(i); }}
              onPointerLeave={e => { if (e.pointerType === "mouse") setActive(null); }}
              onFocus={() => setActive(i)} onClick={() => setActive(i)}
              onBlur={() => setActive(null)} onKeyDown={e => {
                if (e.key === "Escape") setActive(null);
                if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                  e.preventDefault();
                  const next = e.key === "ArrowRight" ? e.currentTarget.nextElementSibling : e.currentTarget.previousElementSibling;
                  if (next instanceof HTMLButtonElement) next.focus();
                } }}>
              <span className={`relative flex items-end justify-center border-b border-stone-200 ${compact ? "h-16" : "h-28"}`}>
                {!future && <span className="w-full max-w-6 rounded-t bg-olive-500 group-hover:bg-olive-700 group-focus:bg-olive-700"
                  style={{ height: height + "%", minHeight: value ? 3 : 0 }} />}
                {!compact && active === i && !future && (
                  <span aria-hidden="true" className="pointer-events-none absolute z-10 whitespace-nowrap rounded-lg bg-stone-900 px-3 py-2 text-xs font-medium text-white shadow-md"
                    style={{ bottom: "calc(" + height + "% + 6px)", left: i < 4 ? 0 : undefined, right: i >= length - 4 ? 0 : undefined }}>
                    {day} &middot; {amount}
                  </span>
                )}
              </span>
              <span className={compact ? "mt-1 block text-[10px]" : "mt-2 block"}>{i + 1}</span>
              {!compact && <span className="mt-1 block pb-2 font-bold">{future ? <>&mdash;</> : count.format(value)}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
