"use client";

import { useActionState } from "react";
import { uploadPortraitAction } from "@/app/dashboard/actions";
import { useDash, useLocale } from "./Locale";
import SubmitButton from "@/components/SubmitButton";

type Role = "bride" | "groom";

function PortraitUpload({ role, url, label }: { role: Role; url: string | null; label: string }) {
  const t = useDash();
  const [state, upload] = useActionState(uploadPortraitAction, null);
  return (
    <div className="space-y-3 rounded-xl border border-stone-200 p-4">
      <h3 className="font-semibold" id={`portrait-${role}`}>{label}</h3>
      {url && <img src={url} alt={label} className="mx-auto aspect-[3/4] w-28 rounded-t-full object-cover object-[50%_30%]" />}
      <form action={upload} className="flex flex-wrap items-center gap-2" aria-labelledby={`portrait-${role}`}>
        <input type="hidden" name="role" value={role} />
        <input type="file" name="photo" accept="image/jpeg,image/png,image/webp" aria-label={label} required className="max-w-full text-sm" />
        <SubmitButton pendingText={t.photo.uploading}>{url ? t.photo.replace : t.photo.upload}</SubmitButton>
      </form>
      {state?.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
      {state?.ok && <p role="status" className="text-sm text-olive-700">{state.ok}</p>}
    </div>
  );
}

export default function PortraitManager({ photos }: { photos: Record<Role, string | null> }) {
  const en = useLocale() === "en";
  return (
    <section className="card space-y-3 p-5">
      <h2 className="font-bold">{en ? "Individual portraits" : "Foto kedua mempelai"}</h2>
      <p className="text-sm text-stone-600">
        {en ? "Upload one vertical photo per person. JPG, PNG or WebP, at least 400 × 400 pixels and up to 8 MB." : "Unggah satu foto tegak untuk masing-masing mempelai. JPG, PNG, atau WebP, minimal 400 × 400 piksel dan maksimal 8 MB."}
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <PortraitUpload role="bride" url={photos.bride} label={en ? "Bride’s photo" : "Foto mempelai perempuan"} />
        <PortraitUpload role="groom" url={photos.groom} label={en ? "Groom’s photo" : "Foto mempelai laki-laki"} />
      </div>
    </section>
  );
}
