"use client";

import { useState } from "react";
import { formatRupiah } from "@/lib/format";
import { revenueFor, salesChannels, type ChannelSales } from "@/lib/salesChannels";

export default function RevenueCard({ lifetime, monthly, monthLabel }: {
  lifetime: ChannelSales[]; monthly: ChannelSales[]; monthLabel: string;
}) {
  const [range, setRange] = useState("month");
  const [channel, setChannel] = useState("");
  const revenue = revenueFor(range === "month" ? monthly : lifetime, channel);
  const selectStyle = "min-w-0 rounded-md border border-stone-300 bg-white px-2 py-1.5 text-xs text-ink";
  return (
    <div className="card min-w-0 space-y-2 p-4">
      <p className="text-xs font-medium text-stone-600">Revenue</p>
      <p aria-live="polite" className="break-words text-2xl font-bold text-olive-700">{formatRupiah(revenue)}</p>
      <div className="flex flex-wrap gap-2">
        <select aria-label="Revenue channel" className={selectStyle} value={channel} onChange={e => setChannel(e.target.value)}>
          <option value="">All channels</option>
          {salesChannels.map(name => <option key={name}>{name}</option>)}
        </select>
        <select aria-label="Revenue period" className={selectStyle} value={range} onChange={e => setRange(e.target.value)}>
          <option value="month">{monthLabel}</option>
          <option value="all">All time</option>
        </select>
      </div>
    </div>
  );
}
