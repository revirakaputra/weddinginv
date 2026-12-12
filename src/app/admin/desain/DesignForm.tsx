"use client";

import { useActionState } from "react";
import { saveDesignAction } from "../actions";
import SubmitButton from "@/components/SubmitButton";
import type { DesignRow } from "@/lib/catalog";

const CATS = ["classic", "modern", "vintage", "floral", "minimalist", "traditional", "luxury", "rustic", "islamic"];

export default function DesignForm({ row, themes, isNew }: { row: Partial<DesignRow>; themes: readonly string[]; isNew: boolean }) {
  const [state, action] = useActionState(saveDesignAction, null);
  const pk = (row.packages ?? "klasik,potret").split(",");
  let gallery = "";
  try { gallery = (JSON.parse(row.gallery ?? "[]") as string[]).join("\n"); } catch {}
  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="isNew" value={isNew ? "1" : "0"} />
      <section className="card grid gap-4 p-5 sm:grid-cols-2">
        <div>
          <label htmlFor="slug" className="label">URL slug</label>
          <input id="slug" name="slug" defaultValue={row.slug} readOnly={!isNew} required pattern="[a-z0-9][a-z0-9-]{1,47}" className="input font-mono" />
          <p className="hint">Store address: /desain/&lt;slug&gt;. {isNew ? "Cannot be changed later." : "Cannot be changed."}</p>
        </div>
        <div>
          <label htmlFor="theme" className="label">Layout template</label>
          <select id="theme" name="theme" defaultValue={row.theme ?? themes[0]} className="input">
            {themes.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <p className="hint">The invitation layout used for the demo and for buyers.</p>
        </div>
        <div><label htmlFor="name_id" className="label">Name (Indonesian)</label><input id="name_id" name="name_id" defaultValue={row.name_id} required maxLength={80} className="input" /></div>
        <div><label htmlFor="name_en" className="label">Name (English)</label><input id="name_en" name="name_en" defaultValue={row.name_en} maxLength={80} className="input" /></div>
        <div><label htmlFor="desc_id" className="label">Description (Indonesian)</label><textarea id="desc_id" name="desc_id" defaultValue={row.desc_id} rows={3} maxLength={600} className="input" /></div>
        <div><label htmlFor="desc_en" className="label">Description (English)</label><textarea id="desc_en" name="desc_en" defaultValue={row.desc_en} rows={3} maxLength={600} className="input" /></div>
        <div>
          <label htmlFor="category" className="label">Collection / category</label>
          <input id="category" name="category" list="cats" defaultValue={row.category ?? "classic"} required className="input" />
          <datalist id="cats">{CATS.map((c) => <option key={c} value={c} />)}</datalist>
          <p className="hint">Pick one or type a new one. Collections with no published designs are hidden.</p>
        </div>
        <div>
          <label htmlFor="colors" className="label">Colors</label>
          <input id="colors" name="colors" defaultValue={row.colors} placeholder="burgundy, gold" className="input" />
          <p className="hint">Comma separated. Known: cream, gold, sage, burgundy, white, black, pink, blue, navy, green, brown, purple.</p>
        </div>
        <fieldset>
          <legend className="label">Available packages</legend>
          <label className="mr-4 inline-flex items-center gap-2 text-sm"><input type="checkbox" name="packages" value="klasik" defaultChecked={pk.includes("klasik")} /> Classic</label>
          <label className="inline-flex items-center gap-2 text-sm"><input type="checkbox" name="packages" value="potret" defaultChecked={pk.includes("potret")} /> Portrait</label>
        </fieldset>
        <div><label htmlFor="sort_order" className="label">Display order</label><input id="sort_order" name="sort_order" type="number" min={0} max={100000} defaultValue={row.sort_order ?? 100} className="input" /><p className="hint">Lower numbers appear first.</p></div>
      </section>

      <section className="card grid gap-4 p-5 sm:grid-cols-2">
        <div>
          <label htmlFor="thumbnail" className="label">Thumbnail URL (optional)</label>
          <input id="thumbnail" name="thumbnail" defaultValue={row.thumbnail_url ?? ""} placeholder="/images/… or https://…" className="input" />
          <p className="hint">Portrait image (4:5). Empty = the template&apos;s built-in artwork.</p>
        </div>
        <div>
          <label htmlFor="demo_url" className="label">Live demo URL (optional)</label>
          <input id="demo_url" name="demo_url" defaultValue={row.demo_url ?? ""} placeholder="Empty = built-in demo" className="input" />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="gallery" className="label">Preview images (one URL per line, max 12)</label>
          <textarea id="gallery" name="gallery" defaultValue={gallery} rows={3} className="input font-mono text-xs" />
          <p className="hint">The first image is also shown when hovering over the product card.</p>
        </div>
      </section>

      <section className="card flex flex-wrap gap-6 p-5">
        <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" name="published" defaultChecked={!!row.published} className="h-4 w-4" /> Published (visible in the store)</label>
        <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" name="featured" defaultChecked={!!row.featured} className="h-4 w-4" /> Featured on the home page</label>
      </section>

      {state?.error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
      {state?.ok && <p role="status" className="rounded-lg bg-olive-50 px-3 py-2 text-sm text-olive-700">{state.ok}</p>}
      <SubmitButton pendingText="Saving…">{isNew ? "Create design" : "Save design"}</SubmitButton>
    </form>
  );
}
