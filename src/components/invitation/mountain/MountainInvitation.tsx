import { formatTanggal, type Locale } from "@/lib/format";
import { guestT } from "@/lib/i18n/guest";
import { GUEST_EXTRA } from "@/lib/i18n/guestExtra";
import { InfoBlock, MoreSections, names, type InvitationData } from "../InvitationView";
import MusicPlayer from "../MusicPlayer";
import MountainStage from "./MountainStage";
import "./mountain.css";

export function MountainCover({ token, couple, guest, eventDate, locale }: {
  token: string; couple: readonly [string, string]; guest: string; eventDate: string | null; locale: Locale;
}) {
  return <MountainStage mode="cover" token={token} names={couple} locale={locale}
    date={eventDate ? formatTanggal(eventDate, true, locale) : undefined} guest={guest} />;
}

export default function MountainInvitation({ data, mode, token }: { data: InvitationData; mode: "live" | "preview"; token?: string }) {
  const text = guestT(data.locale);
  const extra = GUEST_EXTRA[data.locale];
  return (
    <MountainStage key={mode} mode={mode} locale={data.locale} names={names(data)}
      date={data.eventDate ? formatTanggal(data.eventDate, true, data.locale) : undefined} guest={data.salutation}>
      {data.photoUrl && (
        <figure className="mountain-portrait">
          <img src={data.photoUrl} alt={text.photoAlt(data.coupleLabel)} loading="lazy" decoding="async"
            style={{ objectPosition: `${data.focusX}% ${data.focusY}%` }} />
        </figure>
      )}
      <section className="mountain-event-details" aria-label={text.recipient}>
        {data.greeting && <p className="mountain-greeting">{data.greeting}</p>}
        <InfoBlock d={data} mode={mode} token={token} />
      </section>
      <MoreSections d={data} mode={mode} token={token} />
      {mode === "live" && data.musicUrl && <MusicPlayer src={data.musicUrl} labelOn={extra.musicOn} labelOff={extra.musicOff} />}
    </MountainStage>
  );
}
