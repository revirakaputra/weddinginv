import { requireClient } from "@/lib/auth";
import { logoutAction } from "@/app/masuk/actions";
import { dashT } from "@/lib/i18n/dash";
import DashNav from "@/components/dashboard/DashNav";
import { LanguageModal, LanguageSwitch, LocaleProvider } from "@/components/dashboard/Locale";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireClient();
  const locale = user.locale ?? "id";
  const t = dashT(locale);
  return (
    <LocaleProvider locale={locale}>
      <div lang={locale} className="min-h-screen bg-ivory-50 pb-20 md:pb-0">
        <header className="sticky top-0 z-20 border-b border-ivory-200 bg-white/95 backdrop-blur">
          <div className="mx-auto flex max-w-5xl items-center gap-4 px-4 py-3">
            <span className="font-serif text-xl italic text-olive-800">{t.brand}</span>
            <DashNav variant="top" />
            <div className="ml-auto flex items-center gap-2 text-sm">
              <LanguageSwitch />
              <a href="/dashboard/akun" className="hidden text-stone-600 hover:underline sm:inline">{user.email}</a>
              <form action={logoutAction}><button className="btn-secondary btn-sm">{t.logout}</button></form>
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-5xl px-4 py-5">{children}</main>
        <DashNav variant="bottom" />
        {!user.locale && <LanguageModal />}
      </div>
    </LocaleProvider>
  );
}
