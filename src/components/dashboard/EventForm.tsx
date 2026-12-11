"use client";

import { useStableAction } from "@/components/useStableAction";
import { useState } from "react";
import { saveEventAction } from "@/app/dashboard/actions";
import SubmitButton from "@/components/SubmitButton";
import { TIMEZONES } from "@/lib/format";
import { routeUrl, validateMapsUrl } from "@/lib/maps";
import MapPicker from "./MapPicker";
import { useDash } from "./Locale";

type Init = {
  brideName: string; groomName: string; greeting: string; eventDate: string; eventTime: string; timezone: string;
  venueName: string; address: string; mapsUrl: string; lat: number | null; lng: number | null; helpWhatsapp: string;
};

function Err({ m }: { m?: string }) {
  return m ? <p className="mt-1 text-xs font-medium text-red-700">{m}</p> : null;
}

export default function EventForm({ initial, mapsKey }: { initial: Init; mapsKey: string }) {
  const { state, pending, onSubmit } = useStableAction(saveEventAction, null);
  const t = useDash();
  const fe = state?.fieldErrors ?? {};
  const [v, setV] = useState({ brideName: initial.brideName, groomName: initial.groomName, greeting: initial.greeting, eventDate: initial.eventDate, eventTime: initial.eventTime, timezone: initial.timezone || "Asia/Jakarta", helpWhatsapp: initial.helpWhatsapp });
  const bind = (k: keyof typeof v) => ({ name: k, value: v[k], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setV((o) => ({ ...o, [k]: e.target.value })) });
  const [mapsUrl, setMapsUrl] = useState(initial.mapsUrl);
  const [venue, setVenue] = useState(initial.venueName);
  const [address, setAddress] = useState(initial.address);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(initial.lat != null && initial.lng != null ? { lat: initial.lat, lng: initial.lng } : null);
  const check = validateMapsUrl(mapsUrl);
  const tryUrl = routeUrl({ lat: coords?.lat ?? null, lng: coords?.lng ?? null, maps_url: check.ok ? check.url : "", venue_name: venue, address });

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <section className="card space-y-4 p-5">
        <h2 className="font-bold text-ink">{t.form.couple}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="brideName" className="label">{t.form.first}</label>
            <input id="brideName" {...bind("brideName")} maxLength={80} className="input" aria-invalid={!!fe.brideName} />
            <Err m={fe.brideName} />
          </div>
          <div>
            <label htmlFor="groomName" className="label">{t.form.second}</label>
            <input id="groomName" {...bind("groomName")} maxLength={80} className="input" aria-invalid={!!fe.groomName} />
            <Err m={fe.groomName} />
          </div>
        </div>
        <div>
          <label htmlFor="greeting" className="label">{t.form.greeting}</label>
          <textarea id="greeting" {...bind("greeting")} rows={3} maxLength={400} className="input"
            placeholder={t.form.greetingPh} />
          <Err m={fe.greeting} />
        </div>
      </section>

      <section className="card space-y-4 p-5">
        <h2 className="font-bold text-ink">{t.form.schedule}</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="eventDate" className="label">{t.form.date}</label>
            <input id="eventDate" {...bind("eventDate")} type="date" className="input" />
            <Err m={fe.eventDate} />
          </div>
          <div>
            <label htmlFor="eventTime" className="label">{t.form.time}</label>
            <input id="eventTime" {...bind("eventTime")} type="time" className="input" />
            <Err m={fe.eventTime} />
          </div>
          <div>
            <label htmlFor="timezone" className="label">{t.form.tz}</label>
            <select id="timezone" {...bind("timezone")} className="input">
              {TIMEZONES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </div>
        </div>
      </section>

      <section className="card space-y-4 p-5">
        <h2 className="font-bold text-ink">{t.form.location}</h2>
        <div>
          <label htmlFor="venueName" className="label">{t.form.venue}</label>
          <input id="venueName" name="venueName" value={venue} onChange={(e) => setVenue(e.target.value)} maxLength={150} className="input" />
        </div>
        <div>
          <label htmlFor="address" className="label">{t.form.address}</label>
          <textarea id="address" name="address" rows={3} value={address} onChange={(e) => setAddress(e.target.value)} maxLength={500} className="input" />
          <Err m={fe.address} />
        </div>

        {mapsKey && <MapPicker apiKey={mapsKey} value={coords} onChange={setCoords} onPlace={(p) => { if (p.name && !venue) setVenue(p.name); if (p.address && !address) setAddress(p.address); }} />}

        <div>
          <label htmlFor="mapsUrl" className="label">{t.form.maps}</label>
          <input id="mapsUrl" name="mapsUrl" type="url" inputMode="url" value={mapsUrl} onChange={(e) => setMapsUrl(e.target.value)}
            placeholder="https://maps.app.goo.gl/…" className="input" aria-invalid={!check.ok || !!fe.mapsUrl} aria-describedby="maps-help" />
          <p id="maps-help" className="hint">{t.form.mapsHelp}</p>
          <Err m={!check.ok ? t.maps[check.code] : fe.mapsUrl} />
        </div>
        <input type="hidden" name="lat" value={coords?.lat ?? ""} />
        <input type="hidden" name="lng" value={coords?.lng ?? ""} />
        {coords && (
          <p className="text-xs text-stone-600">
            {t.form.pinSaved(coords.lat.toFixed(5), coords.lng.toFixed(5))}{" "}
            <button type="button" className="font-semibold text-red-700 underline" onClick={() => setCoords(null)}>{t.form.removePin}</button>
          </p>
        )}
        <div>
          {tryUrl ? (
            <a href={tryUrl} target="_blank" rel="noopener noreferrer" className="btn-secondary btn-sm">{t.form.tryRoute}</a>
          ) : (
            <span className="text-xs text-stone-500">{t.form.tryRouteHint}</span>
          )}
        </div>
      </section>

      <section className="card space-y-2 p-5">
        <h2 className="font-bold text-ink">{t.form.help}</h2>
        <label htmlFor="helpWhatsapp" className="label">{t.form.helpLabel}</label>
        <input id="helpWhatsapp" {...bind("helpWhatsapp")} type="tel" inputMode="tel" placeholder="0812 3456 7890" className="input" />
        <p className="hint">{t.form.helpHint}</p>
        <Err m={fe.helpWhatsapp} />
      </section>

      <div className="sticky bottom-16 z-10 flex flex-wrap items-center gap-3 rounded-xl border border-ivory-200 bg-white/95 p-3 shadow-sm md:bottom-2">
        <SubmitButton pending={pending} pendingText={t.form.saving}>{t.form.save}</SubmitButton>
        {state?.ok && <p role="status" className="text-sm font-medium text-olive-700">{state.ok}</p>}
        {state?.error && <p role="alert" className="text-sm font-medium text-red-700">{state.error}</p>}
      </div>
    </form>
  );
}
