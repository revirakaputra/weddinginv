import Link from "next/link";
import { notFound } from "next/navigation";
import { getDb } from "@/lib/db";
import { getDesignRow, THEMES } from "@/lib/catalog";
import DesignForm from "../DesignForm";

export const metadata = { title: "Edit design — Seller Area" };

export default async function EditDesign({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ baru?: string }> }) {
  const { slug } = await params;
  const row = await getDesignRow(await getDb(), slug);
  if (!row) notFound();
  const created = (await searchParams).baru === "1";
  return (
    <div className="space-y-4">
      <Link href="/admin/desain" className="text-sm text-olive-700 hover:underline">← Back to designs</Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-ink">{row.name_en || row.name_id}</h1>
        {!!row.published && <div className="flex flex-wrap gap-2">
          <a href={`/desain/${row.slug}`} target="_blank" className="btn-secondary btn-sm">View in store ↗</a>
          <Link href={`/admin/desain/${row.slug}/video`} className="btn-primary btn-sm">Buat video</Link>
        </div>}
      </div>
      {created && <p role="status" className="rounded-lg bg-olive-50 px-3 py-2 text-sm text-olive-700">Design created.</p>}
      {row.style ? (
        <p className="card p-4 text-sm text-stone-600">Template dibuat di Studio Desain dan menggunakan tampilan versi yang disetujui.</p>
      ) : <DesignForm row={row} themes={THEMES} isNew={false} />}
    </div>
  );
}
