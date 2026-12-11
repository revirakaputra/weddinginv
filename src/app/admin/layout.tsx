import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { logoutAction } from "@/app/masuk/actions";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  return (
    <div className="min-h-screen bg-stone-50">
      <header className="sticky top-0 z-20 border-b border-olive-800 bg-olive-800 text-ivory-50">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <Link href="/admin" className="flex items-center gap-2">
            <span className="rounded bg-gold-400 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-olive-800">Penjual</span>
            <span className="font-serif text-xl italic">Undangan Digital</span>
          </Link>
          <nav className="flex gap-4 text-sm" aria-label="Menu penjual">
            <Link href="/admin" className="hover:underline">Pesanan</Link>
            <Link href="/admin/paket" className="hover:underline">Paket &amp; harga</Link>
          </nav>
          <div className="ml-auto flex items-center gap-3 text-sm">
            <span className="hidden text-olive-100 sm:inline">{user.email}</span>
            <form action={logoutAction}>
              <button className="rounded-md border border-olive-400 px-3 py-1 text-xs hover:bg-olive-700">Keluar</button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </div>
  );
}
