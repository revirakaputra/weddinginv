import { formatTanggal, type Locale } from "@/lib/format";
import { guestT } from "@/lib/i18n/guest";
import { GUEST_EXTRA } from "@/lib/i18n/guestExtra";
import { InfoBlock, MoreSections, names, type InvitationData } from "../InvitationView";
import MusicPlayer from "../MusicPlayer";
import PanggungEntrance, { Letters, MEDIA, PanggungMotion, Scene, Sides, Valance } from "./PanggungStage";
import Stage3D from "./Stage3D";
import "./panggung.css";

// Kalimat khusus tema ini (ditulis sendiri untuk Panggung Cat Air).
const WORDS = {
  id: { tagline: "dengan bahagia akan menikah", mark: "Tandai Tanggalnya", invite: "Sampai jumpa di hari bahagia kami", seeYou: "Dengan cinta" },
  en: { tagline: "are joyfully tying the knot", mark: "Mark the Date", invite: "We would love to see you there", seeYou: "With love" },
} as const;

const initial = (s: string) => [...s.trim()][0]?.toUpperCase() ?? "";

// "2028-10-08" -> "08 · 10 · 28"
function shortDate(ymd: string | null) {
  const m = ymd?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${m[3]} · ${m[2]} · ${m[1].slice(2)}` : null;
}

function Locket({ a, b }: { a: string; b: string }) {
  return (
    <svg className="pg-locket" viewBox="0 0 120 170" aria-hidden="true">
      <defs>
        <linearGradient id="pg-silver" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#fbfbfb" /><stop offset=".45" stopColor="#c9cdd3" /><stop offset=".7" stopColor="#eef0f2" /><stop offset="1" stopColor="#9aa0a8" />
        </linearGradient>
      </defs>
      <path d="M60 0 V40" stroke="#c9cdd3" strokeWidth="2" strokeDasharray="3 2" />
      <circle cx="60" cy="44" r="5" fill="none" stroke="url(#pg-silver)" strokeWidth="3" />
      <path d="M60 162 C20 132 4 108 4 84 C4 64 18 50 36 50 C48 50 56 57 60 66 C64 57 72 50 84 50 C102 50 116 64 116 84 C116 108 100 132 60 162 Z"
        fill="url(#pg-silver)" stroke="#8d939c" strokeWidth="2" />
      <path d="M60 150 C28 126 15 106 15 86 C15 70 26 60 38 60 C48 60 55 66 60 76 C65 66 72 60 82 60 C94 60 105 70 105 86 C105 106 92 126 60 150 Z"
        fill="none" stroke="#a7adb5" strokeWidth="1.5" />
      <text x="60" y="108" textAnchor="middle" className="pg-locket-text">{a}{b && ` · ${b}`}</text>
    </svg>
  );
}

function Ribbon() {
  return (
    <svg className="pg-ribbon" viewBox="0 0 220 120" aria-hidden="true">
      <path d="M8 30 C60 6 96 64 116 44 C136 24 120 4 104 16 C88 28 110 62 150 70 C186 78 200 104 214 112"
        fill="none" stroke="#f6efe4" strokeWidth="9" strokeLinecap="round" />
      <path d="M8 30 C60 6 96 64 116 44 C136 24 120 4 104 16 C88 28 110 62 150 70 C186 78 200 104 214 112"
        fill="none" stroke="#d9cdbd" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function Content({ d, mode, token }: { d: InvitationData; mode: "live" | "preview"; token?: string }) {
  const w = WORDS[d.locale];
  const t = guestT(d.locale);
  const extra = GUEST_EXTRA[d.locale];
  const [bride, groom] = names(d);
  const date = shortDate(d.eventDate);
  return (
    <PanggungMotion>
      <header className="pg-stage" data-pg>
        <Scene />
        <Stage3D start="open" date={date} carryDelay={3.9} />
        <Sides />
        <Valance />
        <div className="pg-copy">
          <p className="pg-kicker pg-step" style={{ ["--t" as string]: ".3s" }}>{t.kicker}</p>
          <h1 className="pg-names">
            <span className="pg-write" style={{ ["--t" as string]: ".6s" }}>{bride}</span>
            {groom && <span className="pg-amp pg-step" style={{ ["--t" as string]: "1.7s" }}>&amp;</span>}
            {groom && <span className="pg-write" style={{ ["--t" as string]: "1.9s" }}>{groom}</span>}
          </h1>
          <p className="pg-tagline pg-step" style={{ ["--t" as string]: "3.1s" }}>{w.tagline}</p>
          <p className="pg-mark"><span className="pg-write" style={{ ["--t" as string]: "3.5s" }}>{w.mark}</span></p>
        </div>
        <div className="pg-banner">
          <img className="pg-cloth" src={`${MEDIA}/kain.webp`} alt="" aria-hidden="true" />
          <img className="pg-dove pg-dove-l" src={`${MEDIA}/merpati.webp`} alt="" aria-hidden="true" />
          <img className="pg-dove pg-dove-r" src={`${MEDIA}/merpati.webp`} alt="" aria-hidden="true" />
          {date && <p className="pg-date pg-step" style={{ ["--t" as string]: "6.4s" }}><time dateTime={d.eventDate ?? undefined}>{date}</time></p>}
        </div>
      </header>

      {(d.extras.opening || d.greeting) && (
        <section className="pg-welcome" data-pg>
          {d.extras.opening && <p className="pg-opening-line">{d.extras.opening}</p>}
          {d.greeting && <p>{d.greeting}</p>}
        </section>
      )}

      <section className="pg-velvet" data-pg aria-label={w.invite}>
        <div className="pg-velvet-drop" aria-hidden="true" />
        <div className="pg-spot" aria-hidden="true" />
        <Sides />
        <Valance />
        <div className="pg-velvet-inner">
          {(d.venueName || d.eventDate) && (
            <div className="pg-where">
              {d.venueName && <p className="pg-venue">{d.venueName}</p>}
              {d.eventDate && <p>{formatTanggal(d.eventDate, true, d.locale)}</p>}
            </div>
          )}
          <figure className="pg-photo">
            <div className="pg-print">
              {d.photoUrl
                ? <img src={d.photoUrl} alt={t.photoAlt(d.coupleLabel)} loading="lazy" decoding="async" style={{ objectPosition: `${d.focusX}% ${d.focusY}%` }} />
                : <div className="pg-monogram" aria-hidden="true"><span>{initial(bride)}</span><i>&amp;</i><span>{initial(groom)}</span></div>}
            </div>
            <Ribbon />
            <Locket a={initial(bride)} b={initial(groom)} />
          </figure>
          <p className="pg-invite"><Letters text={w.invite} /></p>
        </div>
      </section>

      <section className="pg-info" data-pg><InfoBlock d={d} mode={mode} token={token} /></section>
      <MoreSections d={d} mode={mode} token={token} />

      <section className="pg-finale" data-pg aria-label={`${w.seeYou}, ${[bride, groom].filter(Boolean).join(" & ")}`}>
        <div className="pg-heart" aria-hidden="true" />
        <p className="pg-finale-copy" aria-hidden="true">
          <span className="pg-finale-kicker">{w.seeYou}</span>
          <span className="pg-finale-names">{initial(bride)}{groom && <> <i>&amp;</i> {initial(groom)}</>}</span>
        </p>
        <Sides />
        <Valance />
      </section>
      {d.musicUrl && <MusicPlayer src={d.musicUrl} labelOn={extra.musicOn} labelOff={extra.musicOff} />}
    </PanggungMotion>
  );
}

export function PanggungCover({ token, couple, salutation, locale }: { token: string; couple: readonly [string, string]; salutation: string; locale: Locale }) {
  return <main className="theme-panggung" lang={locale}><PanggungEntrance {...{ token, couple, salutation, locale }} /></main>;
}

export default function PanggungInvitation({ data: d, mode, token }: { data: InvitationData; mode: "live" | "preview"; token?: string }) {
  const content = <Content d={d} mode={mode} token={token} />;
  return (
    <div className="theme-panggung" lang={d.locale}>
      {mode === "preview" ? <PanggungEntrance couple={names(d)} salutation={d.salutation} locale={d.locale}>{content}</PanggungEntrance> : content}
    </div>
  );
}
