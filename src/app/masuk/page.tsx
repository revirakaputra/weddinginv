import LoginForm from "./LoginForm";
import { GoldDivider } from "@/components/ornaments";

export const metadata = { title: "Masuk — Undangan Digital" };

export default async function MasukPage({ searchParams }: { searchParams: Promise<{ ke?: string }> }) {
  const { ke } = await searchParams;
  return (
    <main className="paper flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.35em] text-gold-600">Undangan Digital</p>
          <h1 className="mt-2 font-serif text-4xl italic text-olive-800">Masuk</h1>
          <GoldDivider className="mt-4" />
        </div>
        <div className="card p-6">
          <LoginForm next={ke ?? ""} />
          <p className="mt-4 text-center text-xs text-stone-500">
            Pasangan pengantin: gunakan link akses yang dikirim penjual untuk masuk pertama kali dan membuat kata sandi.
          </p>
        </div>
      </div>
    </main>
  );
}
