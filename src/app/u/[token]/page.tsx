import type { Metadata } from "next";
import { getDb } from "@/lib/db";
import { guestSecret } from "@/lib/auth";
import { getPackage, guestSalutation, guestView, resolveLink } from "@/lib/services";
import { toInvitationData } from "@/lib/view";
import InvitationView from "@/components/invitation/InvitationView";
import { CoverPage, ExpiredPage, InvalidPage, LockedPage } from "@/components/invitation/GuestStates";
import { normalizeWhatsapp } from "@/lib/format";
import { guestT } from "@/lib/i18n/guest";
import { BurgundyCover } from "@/components/invitation/burgundy/BurgundyInvitation";
import { MinangCover } from "@/components/invitation/minang/MinangInvitation";
import { VelvetCover } from "@/components/invitation/velvet/VelvetInvitation";
import { SakuraCover } from "@/components/invitation/sakura/SakuraInvitation";
import { TamanKertasCover } from "@/components/invitation/taman-kertas/TamanKertasInvitation";
import { MalamLenteraCover } from "@/components/invitation/malam-lentera/MalamLenteraInvitation";
import { GapuraBaliCover } from "@/components/invitation/gapura-bali/GapuraBaliInvitation";
import { WayangKulitCover } from "@/components/invitation/wayang-kulit/WayangKulitInvitation";
import { PanggungCover } from "@/components/invitation/panggung/PanggungInvitation";
import { BilikFotoCover } from "@/components/invitation/bilik-foto/BilikFotoInvitation";
import { CahayaAkadCover } from "@/components/invitation/cahaya-akad/CahayaAkadInvitation";
import { SinemaKitaCover } from "@/components/invitation/sinema-kita/SinemaKitaInvitation";
import { KabutPagiCover } from "@/components/invitation/kabut-pagi/KabutPagiInvitation";
import { SepucukSuratCover } from "@/components/invitation/sepucuk-surat/SepucukSuratInvitation";
import { JalanBerduaCover } from "@/components/invitation/jalan-berdua/JalanBerduaInvitation";
import { isSuratTheme } from "@/components/invitation/sepucuk-surat/warna";
import { listGallery } from "@/lib/gallery";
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
      if (v.event.theme === "sakura-fuji") {
        return <SakuraCover couple={v.event.couple_label} guest={guestSalutation(v.inv, v.event.invitation_locale)}
          locale={v.event.invitation_locale} token={token} />;
      }
      if (v.event.theme === "taman-kertas" || v.event.theme === "malam-lentera" || v.event.theme === "gapura-bali" || v.event.theme === "wayang-kulit") {
        const Cover = { "taman-kertas": TamanKertasCover, "malam-lentera": MalamLenteraCover, "gapura-bali": GapuraBaliCover, "wayang-kulit": WayangKulitCover }[v.event.theme];
        const [a = "", b = ""] = v.event.bride_name || v.event.groom_name ? [v.event.bride_name || "…", v.event.groom_name || "…"] : v.event.couple_label.split(/\s*&\s*/);
        return <Cover token={token} couple={[a, b]} guest={guestSalutation(v.inv, v.event.invitation_locale)} locale={v.event.invitation_locale} />;
      }
      if (v.event.theme === "panggung-cat-air") {
        const [a = "", b = ""] = v.event.bride_name || v.event.groom_name ? [v.event.bride_name || "…", v.event.groom_name || "…"] : v.event.couple_label.split(/\s*&\s*/);
        return <PanggungCover token={token} couple={[a, b]} salutation={guestSalutation(v.inv, v.event.invitation_locale)} locale={v.event.invitation_locale} />;
      }
      if (v.event.theme === "bilik-foto" || v.event.theme === "kamera-instan" || v.event.theme === "tuas-cinta") {
        const [a = "", b = ""] = v.event.bride_name || v.event.groom_name ? [v.event.bride_name || "…", v.event.groom_name || "…"] : v.event.couple_label.split(/\s*&\s*/);
        return <BilikFotoCover token={token} couple={[a, b]} salutation={guestSalutation(v.inv, v.event.invitation_locale)} locale={v.event.invitation_locale} eventDate={v.event.event_date} variant={v.event.theme === "kamera-instan" ? "instant" : v.event.theme === "tuas-cinta" ? "slot" : "booth"} />;
      }
      if (v.event.theme === "jalan-berdua") {
        const [a = "", b = ""] = v.event.bride_name || v.event.groom_name ? [v.event.bride_name || "…", v.event.groom_name || "…"] : v.event.couple_label.split(/\s*&\s*/);
        return <JalanBerduaCover token={token} couple={[a, b]} salutation={guestSalutation(v.inv, v.event.invitation_locale)} locale={v.event.invitation_locale}
          eventDate={v.event.event_date} eventTime={v.event.event_time} timezone={v.event.timezone} venueName={v.event.venue_name} address={v.event.address} />;
      }
      if (v.event.theme === "sinema-kita" || v.event.theme === "kabut-pagi" || isSuratTheme(v.event.theme)) {
        const [a = "", b = ""] = v.event.bride_name || v.event.groom_name ? [v.event.bride_name || "…", v.event.groom_name || "…"] : v.event.couple_label.split(/\s*&\s*/);
        const photos = (await getPackage(db, v.event.package_code))?.allows_photo ? await listGallery(db, v.event.id) : [];
        const focus = photos[0] ? { x: photos[0].focus_x, y: photos[0].focus_y } : photos.length === 0 && v.event.photo_path && (await getPackage(db, v.event.package_code))?.allows_photo ? { x: v.event.photo_focus_x, y: v.event.photo_focus_y } : null;
        if (isSuratTheme(v.event.theme)) return <SepucukSuratCover token={token} theme={v.event.theme} couple={[a, b]} salutation={guestSalutation(v.inv, v.event.invitation_locale)} locale={v.event.invitation_locale} eventDate={v.event.event_date} photoFocus={focus} />;
        const Cover = v.event.theme === "kabut-pagi" ? KabutPagiCover : SinemaKitaCover;
        return <Cover token={token} couple={[a, b]} salutation={guestSalutation(v.inv, v.event.invitation_locale)} locale={v.event.invitation_locale} eventDate={v.event.event_date} photoFocus={focus} />;
      }
      if (v.event.theme === "cahaya-akad") {
        const [a = "", b = ""] = v.event.bride_name || v.event.groom_name ? [v.event.bride_name || "…", v.event.groom_name || "…"] : v.event.couple_label.split(/\s*&\s*/);
        return <CahayaAkadCover token={token} couple={[a, b]} salutation={guestSalutation(v.inv, v.event.invitation_locale)} locale={v.event.invitation_locale} />;
      }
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
        const [a = "", b = ""] = v.event.bride_name || v.event.groom_name ? [v.event.bride_name || "…", v.event.groom_name || "…"] : v.event.couple_label.split(/\s*&\s*/);
        return <VelvetCover token={token} couple={[a, b]} salutation={guestSalutation(v.inv, v.event.invitation_locale)} pax={v.inv.pax} locale={v.event.invitation_locale} />;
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
