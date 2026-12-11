import { currentLocale } from "@/lib/auth";
import { dashT } from "@/lib/i18n/dash";

export default async function Kosong() {
  const t = dashT(await currentLocale());
  return (
    <div className="card p-8 text-center">
      <h1 className="text-xl font-bold">{t.empty.title}</h1>
      <p className="mt-2 text-sm text-stone-600">{t.empty.body}</p>
    </div>
  );
}
