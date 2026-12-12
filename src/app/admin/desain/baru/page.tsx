import Link from "next/link";
import { THEMES } from "@/lib/catalog";
import DesignForm from "../DesignForm";

export const metadata = { title: "New design — Seller Area" };

export default function NewDesign() {
  return (
    <div className="space-y-4">
      <Link href="/admin/desain" className="text-sm text-olive-700 hover:underline">← Back to designs</Link>
      <h1 className="text-2xl font-bold text-ink">New design</h1>
      <DesignForm row={{ published: 0, featured: 0 }} themes={THEMES} isNew />
    </div>
  );
}
