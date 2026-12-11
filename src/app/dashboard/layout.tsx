import { requireClient } from "@/lib/auth";
import { logoutAction } from "@/app/masuk/actions";
import DashNav from "@/components/dashboard/DashNav";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireClient();
  return (
    <div className="min-h-screen bg-ivory-50 pb-20 md:pb-0">
      <header className="sticky top-0 z-20 border-b border-ivory-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center gap-4 px-4 py-3">
          <span className="font-serif text-xl italic text-olive-800">Undangan Saya</span>
          <DashNav variant="top" />
          <div className="ml-auto flex items-center gap-2 text-sm">
            <a href="/dashboard/akun" className="hidden text-stone-600 hover:underline sm:inline">{user.email}</a>
            <form action={logoutAction}><button className="btn-secondary btn-sm">Keluar</button></form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-5">{children}</main>
      <DashNav variant="bottom" />
    </div>
  );
}
