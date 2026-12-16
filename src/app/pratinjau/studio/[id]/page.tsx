import { notFound } from "next/navigation";
import InvitationView from "@/components/invitation/InvitationView";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getCandidate } from "@/lib/designStudio";
import { parseDesignStyle } from "@/lib/designStyle";
import { sampleInvitation } from "@/lib/sampleInvitation";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false } };

export default async function PrivateDesignPreview({
  params, searchParams,
}: { params: Promise<{ id: string }>; searchParams: Promise<{ paket?: string }> }) {
  await requireAdmin();
  const candidate = await getCandidate(await getDb(), (await params).id);
  const style = parseDesignStyle(candidate?.style);
  if (!style) notFound();
  const packageCode = (await searchParams).paket === "klasik" ? "klasik" : "potret";
  return <InvitationView mode="preview" data={{ ...sampleInvitation("klasik", packageCode, "id"), style }} />;
}
