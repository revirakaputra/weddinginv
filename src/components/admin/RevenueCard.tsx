"use client";

import { useState } from "react";
import { formatRupiah } from "@/lib/format";

export default function RevenueCard({ allTime, selectedRevenue, monthLabel }: {
  allTime: number; selectedRevenue: number; monthLabel: string;
}) {
  const [range, setRange] = useState<"all" | "month">("month");
  return (
    <div className="card min-w-0 space-y-1 p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-stone-600">Revenue</p>
        <select aria-label="Revenue period" value={range} onChange={(event) => setRange(event.target.value === "month" ? "month" : "all")}
          className="rounded-md border border-stone-300 bg-white px-2 py-1 text-xs text-ink">
          <option value="all">All time</option>
          <option value="month">Report month</option>
        </select>
      </div>
      <p aria-live="polite" className="break-words text-2xl font-bold text-olive-700">{formatRupiah(range === "month" ? selectedRevenue : allTime)}</p>
      <p className="text-xs text-stone-500">{range === "month" ? `${monthLabel} · WIB` : "Paid orders since launch"}</p>
    </div>
  );
}
