import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getCandidate, MAX_DESIGN_REVISION } from "@/lib/designStudio";
import { getDesignRow } from "@/lib/catalog";
import SubmitButton from "@/components/SubmitButton";
import { reviewCandidateAction } from "../actions";

export const metadata = { title: "Review Template — Studio Desain", robots: { index: false, follow: false } };

export default async function ReviewDesign({
  params, searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ device?: string; paket?: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const db = await getDb();
  const candidate = await getCandidate(db, id);
  if (!candidate) notFound();
  const released = candidate.design_slug ? await getDesignRow(db, candidate.design_slug) : null;
  const { device, paket } = await searchParams;
  const desktop = device === "desktop";
  const packageCode = paket === "klasik" ? "klasik" : "potret";
  const reviewUrl = `/admin/desain/studio/${id}`;
  const previewUrl = `/pratinjau/studio/${id}?paket=${packageCode}`;
  return (
    <div className="space-y-5">
      <Link href="/admin/desain/studio" className="text-sm text-olive-700 hover:underline">← Studio Desain</Link>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-4xl font-semibold text-ink">{candidate.name}</h1>
          <p className="mt-1 text-sm text-stone-600">
            Versi {candidate.revision} · {candidate.status === "pending" ? "Menunggu review" : candidate.status === "approved" ? "Disetujui" : "Ditolak"}
          </p>
        </div>
        {candidate.parent_id && <Link href={`/admin/desain/studio/${candidate.parent_id}`} className="btn-secondary btn-sm">Lihat versi sebelumnya</Link>}
      </div>
      {candidate.feedback && <p className="card whitespace-pre-wrap break-words p-4 text-sm text-stone-700"><strong>Catatan penolakan</strong><br />{candidate.feedback}</p>}
      {candidate.status === "rejected" && candidate.revision === MAX_DESIGN_REVISION && (
        <p className="rounded-lg bg-gold-300/30 p-4 text-sm text-ink">Batas revisi otomatis tercapai. Anda bisa membuat kandidat baru dari Studio Desain.</p>
      )}
      {released?.published === 1 && (
        <div className="flex flex-wrap gap-2">
          <Link href={`/desain/${released.slug}`} className="btn-secondary">Lihat di showcase</Link>
          <Link href={`/admin/desain/${released.slug}/video`} className="btn-primary">Buat video</Link>
        </div>
      )}
      <section className="card overflow-hidden" aria-label="Preview template">
        <div className="flex flex-wrap items-center gap-2 p-3">
          <Link href={`${reviewUrl}?device=hp&paket=${packageCode}`} aria-current={!desktop} className={`${desktop ? "btn-secondary" : "btn-primary"} btn-sm`}>HP</Link>
          <Link href={`${reviewUrl}?device=desktop&paket=${packageCode}`} aria-current={desktop} className={`${desktop ? "btn-primary" : "btn-secondary"} btn-sm`}>Desktop</Link>
          <Link href={`${reviewUrl}?device=${desktop ? "desktop" : "hp"}&paket=${packageCode === "potret" ? "klasik" : "potret"}`} className="btn-secondary btn-sm">Paket {packageCode === "potret" ? "Premium · ganti ke Biasa" : "Biasa · ganti ke Premium"}</Link>
          <a href={previewUrl} target="_blank" rel="noopener noreferrer" className="ml-auto text-sm text-olive-700 hover:underline">Buka di tab baru ↗</a>
        </div>
        <div className="overflow-x-auto bg-stone-200 p-3">
          <iframe title={`Preview ${candidate.name}`} src={previewUrl}
            className={`mx-auto block h-[min(68vh,48rem)] rounded-xl border border-stone-300 bg-white ${desktop ? "w-full min-w-[1024px]" : "w-full max-w-[390px]"}`} />
        </div>
      </section>
      {candidate.status === "pending" && (
        <div className="card grid gap-5 p-4 sm:grid-cols-2">
          <form action={reviewCandidateAction} className="space-y-2">
            <input type="hidden" name="id" value={id} />
            <input type="hidden" name="operation" value="approve" />
            <p className="text-sm text-stone-600">Versi ini akan langsung tampil di showcase.</p>
            <SubmitButton className="btn-primary" pendingText="Menerbitkan…">Setujui dan terbitkan</SubmitButton>
          </form>
          <form action={reviewCandidateAction} className="space-y-2">
            <input type="hidden" name="id" value={id} />
            <input type="hidden" name="operation" value="reject" />
            <label className="block text-sm font-semibold text-ink">
              Catatan revisi (opsional)
              <textarea name="feedback" rows={2} maxLength={600} className="input mt-1 w-full" />
            </label>
            <SubmitButton className="btn-secondary" pendingText="Memproses…">
              {candidate.revision < MAX_DESIGN_REVISION ? "Tolak dan buat ulang" : "Tolak versi terakhir"}
            </SubmitButton>
          </form>
        </div>
      )}
    </div>
  );
}
