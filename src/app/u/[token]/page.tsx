import type { Metadata } from "next";
import { getDb } from "@/lib/db";
import { guestSecret } from "@/lib/auth";
import { guestSalutation, guestView, resolveLink } from "@/lib/services";
import { toInvitationData } from "@/lib/view";
import InvitationView from "@/components/invitation/InvitationView";
import { CoverPage, ExpiredPage, InvalidPage, LockedPage } from "@/components/invitation/GuestStates";
import { normalizeWhatsapp } from "@/lib/format";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ token: string }>; searchParams: Promise<{ bantuan?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { token } = await params;
  const r = await resolveLink(await getDb(), token);
  return {
    title: r ? `Undangan Pernikahan ${r.event.couple_label}` : "Undangan Pernikahan",
    description: "Undangan pribadi. Buka untuk melihat detail acara.",
    robots: { index: false, follow: false },
  };
}

// GET hanya membaca. Aktivasi hanya terjadi lewat tombol "Buka Undangan" (POST server action).
export default async function GuestPage({ params, searchParams }: Props) {
  const { token } = await params;
  const { bantuan } = await searchParams;
  const db = await getDb();
  const r = await resolveLink(db, token);
  const secret = r ? await guestSecret(r.inv.id) : undefined;
  const v = await guestView(db, token, secret);

  switch (v.kind) {
    case "invalid":
      return <InvalidPage />;
    case "expired":
      return <ExpiredPage couple={v.event.couple_label} />;
    case "cover":
      return <CoverPage token={token} couple={v.event.couple_label} salutation={guestSalutation(v.inv)} pax={v.inv.pax} />;
    case "locked":
      return <LockedPage token={token} hasHelp={!!normalizeWhatsapp(v.event.help_whatsapp)} requested={bantuan === "1" || !!v.inv.help_requested_at} />;
    case "open":
      return <InvitationView mode="live" token={token} data={await toInvitationData(db, v.event, v.inv)} />;
  }
}
