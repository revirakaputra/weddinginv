"use client";

import { useActionState } from "react";
import { saveStorefrontAction } from "../actions";
import SubmitButton from "@/components/SubmitButton";
import type { Storefront } from "@/lib/catalog";

type L = { id: string; en: string };
const EMPTY_BANNER = { label: { id: "", en: "" }, title: { id: "", en: "" }, body: { id: "", en: "" }, cta: { id: "", en: "" }, ctaUrl: "", cta2: { id: "", en: "" }, cta2Url: "", design: "", image: "" };

function Pair({ name, label, v, area, max = 160 }: { name: string; label: string; v: L; area?: boolean; max?: number }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {(["id", "en"] as const).map((l) => (
        <div key={l}>
          <label htmlFor={`${name}_${l}`} className="label">{label} ({l === "id" ? "Indonesian" : "English"})</label>
          {area
            ? <textarea id={`${name}_${l}`} name={`${name}_${l}`} defaultValue={v[l]} rows={area ? 4 : 2} maxLength={max} className="input" />
            : <input id={`${name}_${l}`} name={`${name}_${l}`} defaultValue={v[l]} maxLength={max} className="input" />}
        </div>
      ))}
    </div>
  );
}

export default function StorefrontForm({ sf, designs }: { sf: Storefront; designs: { slug: string; name: string }[] }) {
  const [state, action] = useActionState(saveStorefrontAction, null);
  const banners = [...sf.banners, EMPTY_BANNER];
  return (
    <form action={action} className="space-y-6">
      <input type="hidden" name="bcount" value={banners.length} />

      <fieldset className="space-y-3">
        <legend className="font-semibold text-ink">Announcement bar</legend>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="ann_enabled" defaultChecked={sf.announcement.enabled} className="h-4 w-4" /> Show the announcement bar at the top of the store</label>
        <Pair name="ann_text" label="Message" v={sf.announcement.text} />
        <div className="grid gap-3 sm:grid-cols-3">
          <div><label htmlFor="ann_link" className="label">Link (optional)</label><input id="ann_link" name="ann_link" defaultValue={sf.announcement.link} placeholder="/desain" className="input" /></div>
          <div><label htmlFor="ann_linkLabel_id" className="label">Link text (ID)</label><input id="ann_linkLabel_id" name="ann_linkLabel_id" defaultValue={sf.announcement.linkLabel.id} className="input" /></div>
          <div><label htmlFor="ann_linkLabel_en" className="label">Link text (EN)</label><input id="ann_linkLabel_en" name="ann_linkLabel_en" defaultValue={sf.announcement.linkLabel.en} className="input" /></div>
        </div>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="font-semibold text-ink">Hero banners</legend>
        <p className="text-sm text-stone-600">Slides rotate automatically. With no banners, the store shows one default banner. Fill the last empty block to add a banner (max 8).</p>
        {banners.map((b, i) => (
          <div key={i} className="space-y-3 rounded-xl border border-stone-200 p-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-ink">{i < sf.banners.length ? `Banner ${i + 1}` : "New banner"}</p>
              {i < sf.banners.length && <label className="flex items-center gap-2 text-sm text-red-700"><input type="checkbox" name={`b${i}_remove`} /> Remove</label>}
            </div>
            <Pair name={`b${i}_label`} label="Small label" v={b.label} max={60} />
            <Pair name={`b${i}_title`} label="Headline" v={b.title} max={120} />
            <Pair name={`b${i}_body`} label="Description" v={b.body} max={300} />
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor={`b${i}_design`} className="label">Design shown in the phone mockup</label>
                <select id={`b${i}_design`} name={`b${i}_design`} defaultValue={b.design} className="input">
                  <option value="">First featured design</option>
                  {designs.map((d) => <option key={d.slug} value={d.slug}>{d.name}</option>)}
                </select>
              </div>
              <div><label htmlFor={`b${i}_image`} className="label">Or a custom image URL</label><input id={`b${i}_image`} name={`b${i}_image`} defaultValue={b.image} placeholder="/… or https://…" className="input" /></div>
            </div>
            <Pair name={`b${i}_cta`} label="Main button text" v={b.cta} max={40} />
            <div><label htmlFor={`b${i}_ctaUrl`} className="label">Main button link (empty = the design above, or all designs)</label><input id={`b${i}_ctaUrl`} name={`b${i}_ctaUrl`} defaultValue={b.ctaUrl} className="input" /></div>
            <Pair name={`b${i}_cta2`} label="Second button text (optional)" v={b.cta2} max={40} />
            <div><label htmlFor={`b${i}_cta2Url`} className="label">Second button link</label><input id={`b${i}_cta2Url`} name={`b${i}_cta2Url`} defaultValue={b.cta2Url} className="input" /></div>
          </div>
        ))}
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="font-semibold text-ink">Customer support &amp; social media</legend>
        <p className="text-sm text-stone-600">Only filled-in contacts are shown in the store.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <div><label htmlFor="whatsapp" className="label">WhatsApp number</label><input id="whatsapp" name="whatsapp" defaultValue={sf.support.whatsapp} placeholder="0812…" inputMode="tel" className="input" /></div>
          <div><label htmlFor="support_email" className="label">Support email</label><input id="support_email" name="support_email" type="email" defaultValue={sf.support.email} className="input" /></div>
          <div><label htmlFor="instagram" className="label">Instagram username</label><input id="instagram" name="instagram" defaultValue={sf.support.instagram} placeholder="@…" className="input" /></div>
          <div><label htmlFor="tiktok" className="label">TikTok username</label><input id="tiktok" name="tiktok" defaultValue={sf.support.tiktok} placeholder="@…" className="input" /></div>
        </div>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="font-semibold text-ink">Footer &amp; legal pages</legend>
        <Pair name="about" label="Short business description" v={sf.about} area max={300} />
        <Pair name="privacy" label="Privacy Policy" v={sf.privacy} area max={20000} />
        <Pair name="terms" label="Terms & Conditions" v={sf.terms} area max={20000} />
        <p className="hint">The Privacy Policy and Terms links appear in the footer only when filled in.</p>
      </fieldset>

      {state?.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
      {state?.ok && <p role="status" className="text-sm text-olive-700">{state.ok}</p>}
      <SubmitButton pendingText="Saving…">Save storefront</SubmitButton>
    </form>
  );
}
