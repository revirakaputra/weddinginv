"use client";

import { useState, useTransition } from "react";
import { saveExtrasAction } from "@/app/dashboard/actions";
import { MAX_GIFTS, MAX_STORY, type Extras } from "@/lib/extras";
import { DASH_EXTRA } from "@/lib/i18n/dashExtra";
import { useLocale } from "./Locale";

export default function ExtrasForm({ initial }: { initial: Extras }) {
  const t = DASH_EXTRA[useLocale()];
  const [x, setX] = useState<Extras>(initial);
  const [msg, setMsg] = useState<{ ok?: string; error?: string } | null>(null);
  const [pending, start] = useTransition();
  const set = <K extends keyof Extras>(k: K, v: Extras[K]) => setX((o) => ({ ...o, [k]: v }));
  const setAkad = (k: keyof Extras["akad"], v: string | boolean) => setX((o) => ({ ...o, akad: { ...o.akad, [k]: v } }));
  const field = (k: "opening" | "brideFull" | "groomFull" | "brideParents" | "groomParents" | "livestreamUrl") => ({
    value: x[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => set(k, e.target.value),
  });

  function save() {
    setMsg(null);
    start(async () => {
      try {
        setMsg(await saveExtrasAction(x));
      } catch {
        setMsg({ error: t.failed });
      }
    });
  }

  return (
    <div className="space-y-5">
      <section className="card space-y-4 p-5">
        <h2 className="font-bold text-ink">{t.profile}</h2>
        <div>
          <label htmlFor="opening" className="label">{t.opening}</label>
          <input id="opening" className="input" maxLength={300} placeholder={t.openingPh} {...field("opening")} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="brideFull" className="label">{t.brideFull}</label>
            <input id="brideFull" className="input" maxLength={120} {...field("brideFull")} />
          </div>
          <div>
            <label htmlFor="groomFull" className="label">{t.groomFull}</label>
            <input id="groomFull" className="input" maxLength={120} {...field("groomFull")} />
          </div>
          <div>
            <label htmlFor="brideParents" className="label">{t.brideParents}</label>
            <input id="brideParents" className="input" maxLength={200} placeholder={t.parentsPh} {...field("brideParents")} />
          </div>
          <div>
            <label htmlFor="groomParents" className="label">{t.groomParents}</label>
            <input id="groomParents" className="input" maxLength={200} placeholder={t.parentsPh2} {...field("groomParents")} />
          </div>
        </div>
        <p className="hint">{t.profileHint}</p>
      </section>

      <section className="card space-y-4 p-5">
        <h2 className="font-bold text-ink">{t.akad}</h2>
        <label className="flex items-center gap-2 text-sm font-medium">
          <input type="checkbox" className="h-4 w-4 accent-olive-600" checked={x.akad.enabled} onChange={(e) => setAkad("enabled", e.target.checked)} />
          {t.akadToggle}
        </label>
        {x.akad.enabled && (
          <>
            <p className="hint">{t.akadHint}</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="akadDate" className="label">{t.date}</label>
                <input id="akadDate" type="date" className="input" value={x.akad.date} onChange={(e) => setAkad("date", e.target.value)} />
              </div>
              <div>
                <label htmlFor="akadTime" className="label">{t.time}</label>
                <input id="akadTime" type="time" className="input" value={x.akad.time} onChange={(e) => setAkad("time", e.target.value)} />
              </div>
            </div>
            <div>
              <label htmlFor="akadVenue" className="label">{t.venue}</label>
              <input id="akadVenue" className="input" maxLength={150} value={x.akad.venue} onChange={(e) => setAkad("venue", e.target.value)} />
            </div>
            <div>
              <label htmlFor="akadAddress" className="label">{t.address}</label>
              <textarea id="akadAddress" rows={2} className="input" maxLength={500} value={x.akad.address} onChange={(e) => setAkad("address", e.target.value)} />
            </div>
            <div>
              <label htmlFor="akadMaps" className="label">{t.maps}</label>
              <input id="akadMaps" type="url" className="input" placeholder="https://maps.app.goo.gl/…" value={x.akad.mapsUrl} onChange={(e) => setAkad("mapsUrl", e.target.value)} />
            </div>
          </>
        )}
      </section>

      <section className="card space-y-2 p-5">
        <h2 className="font-bold text-ink">{t.live}</h2>
        <label htmlFor="live" className="label">{t.liveLabel}</label>
        <input id="live" type="url" inputMode="url" className="input" placeholder="https://youtube.com/live/…" {...field("livestreamUrl")} />
      </section>

      <section className="card space-y-3 p-5">
        <div>
          <h2 className="font-bold text-ink">{t.story}</h2>
          <p className="hint">{t.storyHint}</p>
        </div>
        {x.story.map((s, i) => (
          <div key={i} className="space-y-2 rounded-lg border border-stone-200 p-3">
            <div className="grid gap-2 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor={`st-${i}`}>{t.storyTitle}</label>
                <input id={`st-${i}`} className="input" maxLength={80} value={s.title} onChange={(e) => set("story", x.story.map((o, j) => (j === i ? { ...o, title: e.target.value } : o)))} />
              </div>
              <div>
                <label className="label" htmlFor={`sd-${i}`}>{t.storyDate}</label>
                <input id={`sd-${i}`} className="input" maxLength={40} value={s.date} onChange={(e) => set("story", x.story.map((o, j) => (j === i ? { ...o, date: e.target.value } : o)))} />
              </div>
            </div>
            <div>
              <label className="label" htmlFor={`sx-${i}`}>{t.storyText}</label>
              <textarea id={`sx-${i}`} rows={3} className="input" maxLength={600} value={s.text} onChange={(e) => set("story", x.story.map((o, j) => (j === i ? { ...o, text: e.target.value } : o)))} />
            </div>
            <button type="button" className="text-sm font-semibold text-red-700 underline" onClick={() => set("story", x.story.filter((_, j) => j !== i))}>{t.remove}</button>
          </div>
        ))}
        {x.story.length < MAX_STORY && (
          <button type="button" className="btn-secondary btn-sm" onClick={() => set("story", [...x.story, { title: "", date: "", text: "" }])}>{t.addStory}</button>
        )}
      </section>

      <section className="card space-y-3 p-5">
        <div>
          <h2 className="font-bold text-ink">{t.gifts}</h2>
          <p className="hint">{t.giftsHint}</p>
        </div>
        {x.gifts.map((g, i) => (
          <div key={i} className="grid gap-2 rounded-lg border border-stone-200 p-3 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end">
            {(["bank", "number", "holder"] as const).map((k) => (
              <div key={k}>
                <label className="label" htmlFor={`g${k}-${i}`}>{t[k]}</label>
                <input id={`g${k}-${i}`} className="input" maxLength={k === "holder" ? 80 : 40} inputMode={k === "number" ? "numeric" : undefined}
                  value={g[k]} onChange={(e) => set("gifts", x.gifts.map((o, j) => (j === i ? { ...o, [k]: e.target.value } : o)))} />
              </div>
            ))}
            <button type="button" className="mb-2 text-sm font-semibold text-red-700 underline" onClick={() => set("gifts", x.gifts.filter((_, j) => j !== i))}>{t.remove}</button>
          </div>
        ))}
        {x.gifts.length < MAX_GIFTS && (
          <button type="button" className="btn-secondary btn-sm" onClick={() => set("gifts", [...x.gifts, { bank: "", number: "", holder: "" }])}>{t.addGift}</button>
        )}
      </section>

      <section className="card p-5">
        <label className="flex items-center gap-2 text-sm font-medium">
          <input type="checkbox" className="h-4 w-4 accent-olive-600" checked={x.wishesEnabled} onChange={(e) => set("wishesEnabled", e.target.checked)} />
          {t.wishesOn}
        </label>
      </section>

      <div className="sticky bottom-16 z-10 flex flex-wrap items-center gap-3 rounded-xl border border-ivory-200 bg-white/95 p-3 shadow-sm md:bottom-2">
        <button type="button" className="btn-primary" disabled={pending} onClick={save}>{pending ? t.saving : t.save}</button>
        {msg?.ok && <p role="status" className="text-sm font-medium text-olive-700">{msg.ok}</p>}
        {msg?.error && <p role="alert" className="text-sm font-medium text-red-700">{msg.error}</p>}
      </div>
    </div>
  );
}
