import Link from "next/link";
export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-3 px-5 text-center">
      <h1 className="font-serif text-4xl text-olive-800">Halaman tidak ditemukan</h1>
      <Link href="/" className="btn-secondary">Kembali ke beranda</Link>
    </main>
  );
}
