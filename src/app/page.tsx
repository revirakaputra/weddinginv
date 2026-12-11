import Link from "next/link";
import { currentUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { GoldDivider } from "@/components/ornaments";

export const dynamic = "force-dynamic";

export default async function Home() {
  const u = await currentUser();
  if (u) redirect(u.role === "admin" ? "/admin" : "/dashboard");
  return (
    <main className="paper flex min-h-screen items-center justify-center px-5">
      <div className="max-w-md text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.35em] text-gold-600">Undangan Digital</p>
        <h1 className="mt-3 font-serif text-5xl italic text-olive-800">Kabar bahagia, tersampaikan dengan anggun</h1>
        <GoldDivider className="my-6" />
        <p className="text-stone-700">Masuk untuk mengelola pesanan (penjual) atau mengatur undangan Anda (pasangan).</p>
        <Link href="/masuk" className="btn-primary mt-6">
          Masuk
        </Link>
      </div>
    </main>
  );
}
