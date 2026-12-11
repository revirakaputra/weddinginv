import { notFound } from "next/navigation";
import { getDb } from "@/lib/db";
import { authorizeEvent } from "@/lib/auth";
import { SAMPLE_RECIPIENT, toInvitationData } from "@/lib/view";
import InvitationView from "@/components/invitation/InvitationView";
import PreviewBanner from "@/components/invitation/PreviewBanner";
import { guestT } from "@/lib/i18n/guest";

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
      {!bingkai && <PreviewBanner mode={guestT(auth.event.invitation_locale).previewMode} text={guestT(auth.event.invitation_locale).previewSample} />}
      <InvitationView mode="preview" data={await toInvitationData(await getDb(), auth.event, SAMPLE_RECIPIENT)} />
    </>
  );
}
