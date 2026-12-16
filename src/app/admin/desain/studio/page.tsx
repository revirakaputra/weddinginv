import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { recentCandidates } from "@/lib/designStudio";
import { parseDesignStyle } from "@/lib/designStyle";
import DesignArt from "@/components/store/DesignArt";
import SubmitButton from "@/components/SubmitButton";
import { generateCandidateAction } from "./actions";

export const metadata = { title: "Studio Desain — Seller Area", robots: { index: false, follow: false } };

const labels = { pending: "Menunggu review", approved: "Disetujui", rejected: "Ditolak" };

export default async function DesignStudioPage() {
  await requireAdmin();
  const candidates = await recentCandidates(await getDb());
  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/desain" className="text-sm text-olive-700 hover:underline">← Designs</Link>
        <h1 className="mt-2 font-serif text-4xl font-semibold text-ink">Studio Desain</h1>
        <p className="mt-1 text-sm text-stone-600">Preview dan setujui kandidat template sebelum tampil di showcase.</p>
      </div>
      <form action={generateCandidateAction} className="card flex flex-wrap items-end gap-3 p-4">
        <label className="min-w-0 flex-1 basis-60 text-sm font-semibold text-ink">
          Arahan desain (opsional)
          <input name="feedback" maxLength={600} placeholder="Misalnya tema minimalis berwarna biru" className="input mt-1 w-full" />
        </label>
        <SubmitButton className="btn-primary" pendingText="Membuat kandidat…">Buat kandidat</SubmitButton>
      </form>
      <section aria-labelledby="candidate-heading">
        <h2 id="candidate-heading" className="mb-3 text-lg font-bold text-ink">Antrean dan riwayat review</h2>
        {candidates.length === 0 ? <p className="card p-4 text-sm text-stone-600">Belum ada kandidat. Buat kandidat pertama untuk mulai review.</p> : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {candidates.map((candidate) => (
              <li key={candidate.id} className="card overflow-hidden">
                <Link href={`/admin/desain/studio/${candidate.id}`} className="block">
                  <DesignArt design={{ theme: "klasik", name: candidate.name, thumbnail: null, style: parseDesignStyle(candidate.style) }} className="aspect-[16/9]" />
                  <div className="p-4">
                    <span className={`badge ${candidate.status === "pending" ? "bg-gold-300/50 text-gold-700" : "bg-stone-100 text-stone-700"}`}>{labels[candidate.status]}</span>
                    <h3 className="mt-2 font-semibold text-ink">{candidate.name}</h3>
                    <p className="text-sm text-stone-600">Versi {candidate.revision} · {candidate.source === "openai" ? "OpenAI" : "Generator Studio"}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
