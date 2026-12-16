import { formatTanggal, type Locale } from "@/lib/format";
import { guestT } from "@/lib/i18n/guest";
import { GUEST_EXTRA } from "@/lib/i18n/guestExtra";
import { InfoBlock, MoreSections, names, type InvitationData } from "../InvitationView";
import MusicPlayer from "../MusicPlayer";
import PaperStage, { type SceneName } from "./PaperStage";
import "./taman-kertas.css";

export function TamanKertasCover({ token, couple, guest, locale, scene }: {
  scene?: SceneName;
  token: string; couple: readonly [string, string]; guest: string; locale: Locale;
}) {
  return <PaperStage scene={scene} token={token} couple={couple} salutation={guest} locale={locale} />;
}

export default function TamanKertasInvitation({ data: d, mode, token, scene }: { scene?: SceneName; data: InvitationData; mode: "live" | "preview"; token?: string }) {
  const t = guestT(d.locale);
  const x = GUEST_EXTRA[d.locale];
  const e = d.extras;
  const couple = names(d);
  return (
    <PaperStage key={mode} scene={scene} couple={couple} salutation={d.salutation} locale={d.locale} live={mode === "live"}
      date={d.eventDate ? formatTanggal(d.eventDate, true, d.locale) : undefined}>
      <section className="tk-sheet tk-ivory">
        <div>
          <h2>{e.opening || x.couple}</h2>
          {d.greeting && <p className="tk-lead whitespace-pre-line">{d.greeting}</p>}
          {d.photoUrl && <img className="tk-photo" src={d.photoUrl} alt={t.photoAlt(d.coupleLabel)} loading="lazy" decoding="async"
            style={{ objectPosition: `${d.focusX}% ${d.focusY}%` }} />}
          <div className="tk-couple">
            <div><p className="tk-names">{couple[0]}</p>{e.brideFull && <b>{e.brideFull}</b>}{e.brideParents && <p>{e.brideParents}</p>}</div>
            {couple[1] && <>
              <span className="tk-amp" aria-hidden="true">&amp;</span>
              <div><p className="tk-names">{couple[1]}</p>{e.groomFull && <b>{e.groomFull}</b>}{e.groomParents && <p>{e.groomParents}</p>}</div>
            </>}
          </div>
        </div>
      </section>
      <section className="tk-sheet tk-blush">
        <div className="tk-info"><InfoBlock d={d} mode={mode} token={token} /></div>
      </section>
      <div className="tk-sheet tk-ivory tk-more"><MoreSections d={d} mode={mode} token={token} showProfile={false} /></div>
      {mode === "live" && d.musicUrl && <MusicPlayer src={d.musicUrl} labelOn={x.musicOn} labelOff={x.musicOff} />}
    </PaperStage>
  );
}
