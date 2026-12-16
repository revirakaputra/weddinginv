import { formatJam, formatTanggal, paxLabel, tzAbbr, type Locale } from "@/lib/format";
import { guestT } from "@/lib/i18n/guest";
import { GUEST_EXTRA } from "@/lib/i18n/guestExtra";
import { InfoBlock, MoreSections, names, type InvitationData } from "../InvitationView";
import MusicPlayer from "../MusicPlayer";
import PaperStage from "../taman-kertas/PaperStage";
import "../taman-kertas/taman-kertas.css";
import "./velvet.css";

export function VelvetCover({ token, couple, salutation, pax, locale }: {
  token: string; couple: readonly [string, string]; salutation: string; pax: number; locale: Locale;
}) {
  return <PaperStage scene="tirai-beludru" token={token} couple={couple} salutation={salutation} locale={locale}
    note={`${paxLabel(pax, locale)}. ${guestT(locale).coverNote}`} />;
}

export default function VelvetInvitation({ data: d, mode, token }: { data: InvitationData; mode: "live" | "preview"; token?: string }) {
  const t = guestT(d.locale);
  const x = GUEST_EXTRA[d.locale];
  return (
    <PaperStage key={mode} scene="tirai-beludru" couple={names(d)} salutation={d.salutation} locale={d.locale} live={mode === "live"}
      date={<>
        {d.eventDate && <p>{formatTanggal(d.eventDate, true, d.locale)}{d.eventTime && ` · ${t.at(formatJam(d.eventTime, d.locale), tzAbbr(d.timezone))}`}</p>}
        {d.venueName && <p>{d.venueName}</p>}
      </>}>
      {d.photoUrl && (
        <figure className="velvet-portrait">
          <img src={d.photoUrl} alt={t.photoAlt(d.coupleLabel)} loading="lazy" decoding="async"
            style={{ objectPosition: `${d.focusX}% ${d.focusY}%` }} />
        </figure>
      )}
      <section aria-label={t.recipient} className="velvet-details">
        {d.greeting && <p className="velvet-greeting">{d.greeting}</p>}
        <InfoBlock d={d} mode={mode} token={token} />
      </section>
      <MoreSections d={d} mode={mode} token={token} />
      {d.musicUrl && <MusicPlayer src={d.musicUrl} labelOn={x.musicOn} labelOff={x.musicOff} />}
    </PaperStage>
  );
}
