"use client";

import { useEffect, useRef, useState } from "react";
import { useDash } from "./Locale";

const DEVICES = [
  { key: "laptop" as const, w: 1440, h: 900 },
  { key: "tablet" as const, w: 768, h: 1024 },
  { key: "hp" as const, w: 390, h: 844 },
] as const;

export default function DevicePreview({ eventId, guests }: { eventId: string; guests: { id: string; label: string }[] }) {
  const t = useDash();
  const [device, setDevice] = useState<(typeof DEVICES)[number]>(DEVICES[2]);
  const [guest, setGuest] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setScale(Math.min(1, el.clientWidth / device.w)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [device]);

  const src = guest ? `/pratinjau/tamu/${guest}` : `/pratinjau/acara/${eventId}?bingkai=1`;

  return (
    <div className="space-y-3">
      <div className="card flex flex-wrap items-end gap-3 p-3">
        <div role="group" aria-label={t.preview.devicesAria} className="flex gap-1">
          {DEVICES.map((d) => (
            <button key={d.key} type="button" aria-pressed={device.key === d.key} onClick={() => setDevice(d)}
              className={`rounded-lg px-3 py-2 text-sm font-medium ${device.key === d.key ? "bg-olive-600 text-white" : "bg-stone-100 text-stone-700"}`}>
              {t.photo.devices[d.key]}
            </button>
          ))}
        </div>
        <div className="min-w-48 flex-1">
          <label htmlFor="prev-guest" className="label">{t.preview.personalize}</label>
          <select id="prev-guest" className="input" value={guest} onChange={(e) => setGuest(e.target.value)}>
            <option value="">{t.preview.sample}</option>
            {guests.map((g) => <option key={g.id} value={g.id}>{g.label}</option>)}
          </select>
        </div>
        <a href={src.replace("?bingkai=1", "")} target="_blank" className="btn-secondary btn-sm">{t.preview.fullscreen}</a>
      </div>
      <div ref={box} className="w-full overflow-hidden rounded-xl border border-stone-200 bg-stone-200/60 p-0">
        <div style={{ width: device.w * scale, height: device.h * scale }} className="mx-auto">
          <iframe
            key={src + device.key}
            src={src}
            title={t.preview.frameTitle(t.photo.devices[device.key])}
            style={{ width: device.w, height: device.h, transform: `scale(${scale})`, transformOrigin: "top left" }}
            className="border-0 bg-white"
          />
        </div>
      </div>
      <p className="text-xs text-stone-500">{t.preview.size(device.w, device.h, scale < 1 ? Math.round(scale * 100) : null)}</p>
    </div>
  );
}
