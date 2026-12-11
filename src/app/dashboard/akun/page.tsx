import PasswordForm from "./PasswordForm";

export const metadata = { title: "Akun — Undangan Saya" };

export default async function Akun({ searchParams }: { searchParams: Promise<{ baru?: string }> }) {
  const { baru } = await searchParams;
  return (
    <div className="mx-auto max-w-md">
      {baru && (
        <div className="mb-4 rounded-xl border border-olive-200 bg-olive-50 p-4 text-sm text-olive-800">
          Selamat datang! Buat kata sandi agar Anda bisa masuk kembali kapan saja dari halaman <strong>/masuk</strong>.
        </div>
      )}
      <div className="card p-6">
        <h1 className="text-xl font-bold">Kata sandi</h1>
        <PasswordForm />
      </div>
    </div>
  );
}
