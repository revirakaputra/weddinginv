"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
// Mode peta interaktif opsional. Hanya dimuat di dashboard dan hanya bila kunci API tersedia.
import { useEffect, useRef, useState } from "react";

let loader: Promise<any> | null = null;
function loadMaps(key: string): Promise<any> {
  const w = window as any;
  if (w.google?.maps?.places) return Promise.resolve(w.google);
  if (!loader) {
    loader = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&libraries=places&language=id&region=ID&loading=async&callback=__initUndanganMaps`;
      s.async = true;
      w.__initUndanganMaps = () => resolve(w.google);
      s.onerror = () => { loader = null; reject(new Error("load")); };
      document.head.appendChild(s);
    });
  }
  return loader;
}

export default function MapPicker({ apiKey, value, onChange, onPlace }: {
  apiKey: string;
  value: { lat: number; lng: number } | null;
  onChange: (c: { lat: number; lng: number }) => void;
  onPlace: (p: { name?: string; address?: string }) => void;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mapEl = useRef<HTMLDivElement>(null);
  const searchEl = useRef<HTMLInputElement>(null);
  const cb = useRef({ onChange, onPlace });
  cb.current = { onChange, onPlace };
  const initial = useRef(value);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    loadMaps(apiKey)
      .then((google) => {
        if (cancelled || !mapEl.current || !searchEl.current) return;
        const start = initial.current ?? { lat: -6.2, lng: 106.816666 };
        const map = new google.maps.Map(mapEl.current, { center: start, zoom: initial.current ? 17 : 11, mapTypeControl: false, streetViewControl: false });
        const marker = new google.maps.Marker({ position: start, map, draggable: true, visible: !!initial.current });
        marker.addListener("dragend", () => {
          const p = marker.getPosition();
          cb.current.onChange({ lat: p.lat(), lng: p.lng() });
        });
        map.addListener("click", (e: any) => {
          marker.setPosition(e.latLng);
          marker.setVisible(true);
          cb.current.onChange({ lat: e.latLng.lat(), lng: e.latLng.lng() });
        });
        const ac = new google.maps.places.Autocomplete(searchEl.current, { fields: ["geometry", "name", "formatted_address"], componentRestrictions: { country: "id" } });
        ac.addListener("place_changed", () => {
          const place = ac.getPlace();
          if (!place.geometry?.location) return;
          map.setCenter(place.geometry.location);
          map.setZoom(18);
          marker.setPosition(place.geometry.location);
          marker.setVisible(true);
          cb.current.onChange({ lat: place.geometry.location.lat(), lng: place.geometry.location.lng() });
          cb.current.onPlace({ name: place.name, address: place.formatted_address });
        });
      })
      .catch(() => setError("Peta interaktif gagal dimuat. Periksa kunci API, atau gunakan mode tempel link di bawah."));
    return () => { cancelled = true; };
  }, [open, apiKey]);

  if (!open) {
    return (
      <button type="button" className="btn-secondary btn-sm" onClick={() => setOpen(true)}>
        Pilih titik di peta interaktif
      </button>
    );
  }
  return (
    <div className="space-y-2 rounded-xl border border-olive-200 p-3">
      <label htmlFor="map-search" className="label">Cari tempat atau alamat</label>
      <input id="map-search" ref={searchEl} className="input" placeholder="Contoh: Gedung Serbaguna Melati" onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault(); }} />
      <div ref={mapEl} className="h-72 w-full rounded-lg bg-stone-100" role="application" aria-label="Peta lokasi acara" />
      <p className="hint">Geser pin sampai tepat di pintu masuk. Koordinat tersimpan saat Anda menekan “Simpan acara”.</p>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </div>
  );
}
