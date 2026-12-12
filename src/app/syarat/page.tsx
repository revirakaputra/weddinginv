import LegalPage from "@/components/store/LegalPage";

export const dynamic = "force-dynamic";
export const metadata = { title: "Syarat & Ketentuan / Terms" };

export default function Page() {
  return <LegalPage kind="terms" />;
}
