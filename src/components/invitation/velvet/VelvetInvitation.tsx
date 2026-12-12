import { formatJam, formatTanggal, paxLabel, tzAbbr, type Locale } from "@/lib/format";
import { guestT } from "@/lib/i18n/guest";
import { GUEST_EXTRA } from "@/lib/i18n/guestExtra";
import { InfoBlock, MoreSections, names, type InvitationData } from "../InvitationView";
import MusicPlayer from "../MusicPlayer";
import VelvetDance from "./VelvetDance";
import VelvetEntrance from "./VelvetEntrance";
import "./velvet.css";

export function VelvetCover({ token, couple, salutation, pax, locale }: {
  token: string; couple: string; salutation: string; pax: number; locale: Locale;
}) {
  return (
    <main className="theme-velvet" lang={locale}>
      <VelvetEntrance token={token} locale={locale} couple={couple} salutation={salutation} pax={paxLabel(pax, locale)} />
    </main>
  );
}

export default function VelvetInvitation({ data: d, mode, token }: { data: InvitationData; mode: "live" | "preview"; token?: string }) {
  const t = guestT(d.locale);
  const x = GUEST_EXTRA[d.locale];
  const couple = names(d).filter(Boolean).join(" & ");
  const content = (
    <>
      <header className="velvet-hero">
        <VelvetDance locale={d.locale} />
        <div className="velvet-hero-copy">
          <p className="velvet-kicker">{t.kicker}</p>
          <h1 className="velvet-names">{couple}</h1>
          <hr />
          {d.eventDate && <p>{formatTanggal(d.eventDate, true, d.locale)}{d.eventTime && ` · ${t.at(formatJam(d.eventTime, d.locale), tzAbbr(d.timezone))}`}</p>}
          {d.venueName && <p className="velvet-hero-venue">{d.venueName}</p>}
        </div>
      </header>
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
    </>
  );
  return (
    <div className="theme-velvet" lang={d.locale}>
      {mode === "preview" ? <VelvetEntrance locale={d.locale} couple={couple}>{content}</VelvetEntrance> : content}
    </div>
  );
}
