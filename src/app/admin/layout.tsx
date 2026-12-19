import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { logoutAction } from "@/app/masuk/actions";
import { getDb } from "@/lib/db";
import { sellerUnread } from "@/lib/chat";
import SellerChatNotifier from "@/components/chat/SellerChatNotifier";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  const unread = (await sellerUnread(await getDb())).total;
  return (
    <div className="min-h-screen bg-stone-50">
      <header className="sticky top-0 z-20 border-b border-olive-800 bg-olive-800 text-ivory-50">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <Link href="/admin" className="flex items-center gap-2">
            <span className="rounded bg-gold-400 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-olive-800">Seller</span>
            <span className="font-serif text-xl italic">Digital Invitations</span>
          </Link>
          <nav className="flex gap-4 text-sm" aria-label="Seller menu">
            <Link href="/admin" className="hover:underline">Dashboard</Link>
            <SellerChatNotifier initial={unread} />
            <Link href="/admin/desain" className="hover:underline">Designs</Link>
            <Link href="/admin/toko" className="hover:underline">Store &amp; promo</Link>
            <a href="/" target="_blank" className="hover:underline">View store ↗</a>
          </nav>
          <div className="ml-auto flex items-center gap-3 text-sm">
            <span className="hidden text-olive-100 sm:inline">{user.email}</span>
            <form action={logoutAction}>
              <button className="rounded-md border border-olive-400 px-3 py-1 text-xs hover:bg-olive-700">Sign out</button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </div>
  );
}
