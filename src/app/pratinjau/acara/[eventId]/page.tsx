import { notFound } from "next/navigation";
import { getDb } from "@/lib/db";
import { authorizeEvent } from "@/lib/auth";
import { SAMPLE_RECIPIENT, toInvitationData } from "@/lib/view";
import InvitationView from "@/components/invitation/InvitationView";
import PreviewBanner from "@/components/invitation/PreviewBanner";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pratinjau undangan", robots: { index: false } };

// Pratinjau tidak membaca/menulis sesi tamu dan tidak menyimpan RSVP.
export default async function PreviewEvent({ params, searchParams }: { params: Promise<{ eventId: string }>; searchParams: Promise<{ bingkai?: string }> }) {
  const { eventId } = await params;
  const { bingkai } = await searchParams;
  const auth = await authorizeEvent(eventId).catch(() => null);
  if (!auth) notFound();
  return (
    <>
      {!bingkai && <PreviewBanner text="Pratinjau dengan tamu contoh “Amar Maulana”, 2 orang." />}
      <InvitationView mode="preview" data={await toInvitationData(await getDb(), auth.event, SAMPLE_RECIPIENT)} />
    </>
  );
}
