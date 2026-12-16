import { guestT } from "@/lib/i18n/guest";
import { GUEST_EXTRA } from "@/lib/i18n/guestExtra";
import type { Locale } from "@/lib/format";
import { InfoBlock, MoreSections, type InvitationData } from "../InvitationView";
import MusicPlayer from "../MusicPlayer";
import SakuraStage from "./SakuraStage";
import "./sakura.css";

export function SakuraCover({ couple, guest, locale, token }: {
  couple: string; guest: string; locale: Locale; token: string;
}) {
  return <SakuraStage couple={couple} guest={guest} locale={locale} token={token} />;
}

export default function SakuraInvitation({ data, mode, token }: {
  data: InvitationData; mode: "live" | "preview"; token?: string;
}) {
  const extra = GUEST_EXTRA[data.locale];
  return (
    <SakuraStage couple={data.coupleLabel} guest={data.salutation} locale={data.locale} live={mode === "live"}>
      <section className="sakura-event" aria-label={guestT(data.locale).recipient}>
        {data.photoUrl && <img src={data.photoUrl} alt={guestT(data.locale).photoAlt(data.coupleLabel)}
          loading="lazy" style={{ objectPosition: `${data.focusX}% ${data.focusY}%` }} />}
        {data.greeting && <p>{data.greeting}</p>}
        <InfoBlock d={data} mode={mode} token={token} />
      </section>
      <MoreSections d={data} mode={mode} token={token} />
      {mode === "live" && data.musicUrl && <MusicPlayer src={data.musicUrl} labelOn={extra.musicOn} labelOff={extra.musicOff} />}
    </SakuraStage>
  );
}
