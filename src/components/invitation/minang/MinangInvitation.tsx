import { formatTanggal, type Locale } from "@/lib/format";
import { guestT } from "@/lib/i18n/guest";
import { GUEST_EXTRA } from "@/lib/i18n/guestExtra";
import { InfoBlock, MoreSections, names, type InvitationData } from "../InvitationView";
import MusicPlayer from "../MusicPlayer";
import MinangEntrance, { MinangMotion } from "./MinangEntrance";
import "./minang.css";

const MEDIA = "/themes/minangkabau";
const LAYERS = [
  ["fern", "dedaunan"],
  ["rear", "botani-mempelai"],
  ["flowers", "bunga"],
  ["front", "botani-mempelai"],
] as const;

function Portrait({ role, label, name, full, parents, path }: { role: string; label: string; name: string; full: string; parents: string; path?: string | null }) {
  const initial = [...name.trim()][0]?.toUpperCase();
  return (
    <article className={`mn-person mn-${role}`}>
      <p className="mn-kicker">{label}</p>
      <h3 className="mn-names">{name}</h3>
      <div className="mn-scene">
        <div className="mn-arch" aria-hidden="true" />
        {LAYERS.map(([layer, image]) => (
          <div key={layer} className={`mn-layer mn-${layer}`} aria-hidden="true">
            <img src={`${MEDIA}/${image}.webp`} alt="" loading="lazy" />
          </div>
        ))}
        {path && <img className={`mn-portrait ${path.startsWith(`${MEDIA}/`) ? "mn-sample" : ""}`} src={path} alt={name} loading="lazy" />}
        <div className="mn-petals" aria-hidden="true"><i /><i /><i /><i /></div>
        {initial && <span className={`mn-initial ${!path ? "mn-initial-empty" : ""}`} aria-hidden="true">{initial}</span>}
      </div>
      <p className="mn-full">{full || name}</p>
      {parents && <p className="mn-parents">{parents}</p>}
    </article>
  );
}

export function MinangCover({ token, couple, salutation, locale }: { token: string; couple: string; salutation: string; locale: Locale }) {
  return <main className="theme-minang" lang={locale}><MinangEntrance {...{ token, couple, salutation, locale }} /></main>;
}

export default function MinangInvitation({ data: d, mode, token }: { data: InvitationData; mode: "live" | "preview"; token?: string }) {
  const copy = guestT(d.locale);
  const extra = GUEST_EXTRA[d.locale];
  const [bride, groom] = names(d);
  const couple = [bride, groom].filter(Boolean).join(" & ");
  const content = (
    <MinangMotion>
      <header className="mn-hero">
        <p className="mn-kicker">{copy.kicker}</p>
        <h1 className="mn-names">{couple}</h1>
        {d.eventDate && <p>{formatTanggal(d.eventDate, true, d.locale)}</p>}
        <img className="mn-hero-fern" src={`${MEDIA}/dedaunan.webp`} alt="" />
        <img className="mn-hero-bloom" src={`${MEDIA}/bunga.webp`} alt="" />
        <div className="mn-sky" aria-hidden="true"><i /><i /><i /></div>
        <div className="mn-hero-leaves" aria-hidden="true"><i /><i /><i /><i /></div>
      </header>
      <section className="mn-welcome">
        {d.extras.opening && <p>{d.extras.opening}</p>}
        {d.greeting && <p>{d.greeting}</p>}
      </section>
      <section className="mn-couple" aria-labelledby="mn-couple-title">
        <h2 id="mn-couple-title">{extra.couple}</h2>
        {bride && <Portrait role="bride" label={d.locale === "id" ? "Anak Daro" : "The Bride"} name={bride} full={d.extras.brideFull} parents={d.extras.brideParents} path={d.portraits?.bride} />}
        {groom && <Portrait role="groom" label={d.locale === "id" ? "Marapulai" : "The Groom"} name={groom} full={d.extras.groomFull} parents={d.extras.groomParents} path={d.portraits?.groom} />}
      </section>
      <section className="mn-info"><InfoBlock d={d} mode={mode} token={token} /></section>
      <MoreSections d={d} mode={mode} token={token} showProfile={false} />
      {d.musicUrl && <MusicPlayer src={d.musicUrl} labelOn={extra.musicOn} labelOff={extra.musicOff} />}
    </MinangMotion>
  );
  return (
    <div className="theme-minang" lang={d.locale}>
      {mode === "preview" ? <MinangEntrance couple={couple} salutation={d.salutation} locale={d.locale}>{content}</MinangEntrance> : content}
    </div>
  );
}
