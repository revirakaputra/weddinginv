import { notFound } from "next/navigation";
import { getDb } from "@/lib/db";
import { authorizeInvitation } from "@/lib/auth";
import { toInvitationData } from "@/lib/view";
import InvitationView from "@/components/invitation/InvitationView";
import PreviewBanner from "@/components/invitation/PreviewBanner";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pratinjau undangan tamu", robots: { index: false } };

export default async function PreviewGuest({ params }: { params: Promise<{ invId: string }> }) {
  const { invId } = await params;
  const auth = await authorizeInvitation(invId).catch(() => null);
  if (!auth) notFound();
  return (
    <>
      <PreviewBanner text="Pratinjau personal. Link tamu tidak terkunci dan jawaban tidak disimpan." />
      <InvitationView mode="preview" data={await toInvitationData(await getDb(), auth.event, { ...auth.inv, rsvp: "belum" })} />
    </>
  );
}
