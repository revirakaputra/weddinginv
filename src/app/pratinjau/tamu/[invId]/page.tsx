import { notFound } from "next/navigation";
import { getDb } from "@/lib/db";
import { authorizeInvitation } from "@/lib/auth";
import { toInvitationData } from "@/lib/view";
import InvitationView from "@/components/invitation/InvitationView";
import PreviewBanner from "@/components/invitation/PreviewBanner";
import { guestT } from "@/lib/i18n/guest";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pratinjau undangan tamu", robots: { index: false } };

export default async function PreviewGuest({ params }: { params: Promise<{ invId: string }> }) {
  const { invId } = await params;
  const auth = await authorizeInvitation(invId).catch(() => null);
  if (!auth) notFound();
  return (
    <>
      <PreviewBanner mode={guestT(auth.event.invitation_locale).previewMode} text={guestT(auth.event.invitation_locale).previewGuest} />
      <InvitationView mode="preview" data={await toInvitationData(await getDb(), auth.event, { ...auth.inv, rsvp: "belum" })} />
    </>
  );
}
