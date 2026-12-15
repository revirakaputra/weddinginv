import type { Metadata } from "next";
import { getDb } from "@/lib/db";
import { guestSecret } from "@/lib/auth";
import { guestSalutation, guestView, resolveLink } from "@/lib/services";
import { toInvitationData } from "@/lib/view";
import InvitationView from "@/components/invitation/InvitationView";
import { CoverPage, ExpiredPage, InvalidPage, LockedPage } from "@/components/invitation/GuestStates";
import { normalizeWhatsapp } from "@/lib/format";
import { guestT } from "@/lib/i18n/guest";
import { BurgundyCover } from "@/components/invitation/burgundy/BurgundyInvitation";
import { MinangCover } from "@/components/invitation/minang/MinangInvitation";
import { VelvetCover } from "@/components/invitation/velvet/VelvetInvitation";
import { MountainCover } from "@/components/invitation/mountain/MountainInvitation";
import { parseDesignStyle } from "@/lib/designStyle";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ token: string }>; searchParams: Promise<{ bantuan?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { token } = await params;
  const r = await resolveLink(await getDb(), token);
  const t = guestT(r?.event.invitation_locale ?? "id");
  return {
    title: r ? t.title(r.event.couple_label) : t.titlePlain,
    description: t.description,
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
      return <ExpiredPage couple={v.event.couple_label} locale={v.event.invitation_locale} />;
    case "cover":
      if (v.event.theme === "taman-pegunungan") {
        const [first, second] = v.event.couple_label.split(/\s*&\s*/, 2);
        const couple = v.event.bride_name || v.event.groom_name
          ? [v.event.bride_name || "…", v.event.groom_name || "…"] as const
          : [first, second ?? ""] as const;
        return <MountainCover token={token} couple={couple} guest={guestSalutation(v.inv, v.event.invitation_locale)}
          eventDate={v.event.event_date} locale={v.event.invitation_locale} />;
      }
      if (v.event.theme === "minangkabau") {
        return <MinangCover token={token} couple={v.event.couple_label} salutation={guestSalutation(v.inv, v.event.invitation_locale)} locale={v.event.invitation_locale} />;
      }
      if (v.event.theme === "tirai-beludru") {
        return <VelvetCover token={token} couple={v.event.couple_label} salutation={guestSalutation(v.inv, v.event.invitation_locale)} pax={v.inv.pax} locale={v.event.invitation_locale} />;
      }
      if (v.event.theme === "burgundy") {
        const [a = "", b = ""] = v.event.bride_name || v.event.groom_name ? [v.event.bride_name, v.event.groom_name] : v.event.couple_label.split(/\s*&\s*/);
        return <BurgundyCover token={token} names={[a, b]} salutation={guestSalutation(v.inv, v.event.invitation_locale)} pax={v.inv.pax} locale={v.event.invitation_locale} note={guestT(v.event.invitation_locale).coverNote} />;
      }
      return <CoverPage token={token} couple={v.event.couple_label} salutation={guestSalutation(v.inv, v.event.invitation_locale)} pax={v.inv.pax} locale={v.event.invitation_locale} style={parseDesignStyle(v.event.design_style)} />;
    case "locked":
      return <LockedPage token={token} hasHelp={!!normalizeWhatsapp(v.event.help_whatsapp)} requested={bantuan === "1" || !!v.inv.help_requested_at} locale={v.event.invitation_locale} />;
    case "open":
      return <InvitationView mode="live" token={token} data={await toInvitationData(db, v.event, v.inv)} />;
  }
}
