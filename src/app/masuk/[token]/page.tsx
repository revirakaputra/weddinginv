import { getDb } from "@/lib/db";
import { peekAccessLink } from "@/lib/services";
import { consumeLinkAction } from "../actions";
import SubmitButton from "@/components/SubmitButton";
import Link from "next/link";

export const dynamic = "force-dynamic";
export const metadata = { title: "Link akses — Undangan Digital", robots: { index: false } };

// GET tidak memakai link (aman dari pratinjau WhatsApp/crawler). Link dipakai saat tombol ditekan.
export default async function AccessLinkPage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ gagal?: string }> }) {
  const { token } = await params;
  const { gagal } = await searchParams;
  const row = await peekAccessLink(await getDb(), token);
  return (
    <main className="paper flex min-h-screen items-center justify-center px-4">
      <div className="card w-full max-w-sm p-6 text-center">
        {row && !gagal ? (
          <>
            <h1 className="font-serif text-3xl italic text-olive-800">Selamat datang</h1>
            <p className="mt-2 text-sm text-stone-700">Masuk ke dashboard undangan sebagai <strong>{row.email}</strong>.</p>
            <form action={consumeLinkAction} className="mt-5">
              <input type="hidden" name="token" value={token} />
              <SubmitButton className="btn-primary w-full" pendingText="Masuk…">Masuk ke dashboard</SubmitButton>
            </form>
            <p className="mt-3 text-xs text-stone-500">Link ini hanya dapat dipakai satu kali.</p>
          </>
        ) : (
          <>
            <h1 className="font-serif text-3xl text-ink">Link akses tidak berlaku</h1>
            <p className="mt-2 text-sm text-stone-700">Link sudah dipakai atau kedaluwarsa. Minta link akses baru kepada penjual, atau masuk dengan kata sandi.</p>
            <Link href="/masuk" className="btn-secondary mt-4">Ke halaman masuk</Link>
          </>
        )}
      </div>
    </main>
  );
}
