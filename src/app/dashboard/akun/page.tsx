import { currentLocale } from "@/lib/auth";
import { dashT } from "@/lib/i18n/dash";
import PasswordForm from "./PasswordForm";

export async function generateMetadata() {
  return { title: dashT(await currentLocale()).metaTitle.account };
}

export default async function Akun({ searchParams }: { searchParams: Promise<{ baru?: string }> }) {
  const { baru } = await searchParams;
  const t = dashT(await currentLocale());
  return (
    <div className="mx-auto max-w-md">
      {baru && (
        <div className="mb-4 rounded-xl border border-olive-200 bg-olive-50 p-4 text-sm text-olive-800">
          {t.account.welcome} <strong>/masuk</strong>.
        </div>
      )}
      <div className="card p-6">
        <h1 className="text-xl font-bold">{t.account.title}</h1>
        <PasswordForm />
      </div>
    </div>
  );
}
