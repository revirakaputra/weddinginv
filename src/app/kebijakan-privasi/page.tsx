import LegalPage from "@/components/store/LegalPage";

export const dynamic = "force-dynamic";
export const metadata = { title: "Kebijakan Privasi / Privacy Policy" };

export default function Page() {
  return <LegalPage kind="privacy" />;
}
