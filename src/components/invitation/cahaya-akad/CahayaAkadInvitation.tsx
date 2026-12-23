// Tema Cahaya Akad: tamu serasa datang ke masjid pagi hari. Pintu gading terbuka, cahaya masuk, nama ditulis
// seperti goresan tinta hijau zaitun, Ar-Rum 21 muncul baris demi baris, akad dan resepsi di dua lengkung.
// Semua isi (nama, orang tua, acara, RSVP, amplop, musik) berasal dari data pesanan. Foto pasangan tidak dipakai.
import type { CSSProperties } from "react";
import { formatJam, formatTanggal, tzAbbr, type Locale } from "@/lib/format";
import { guestT } from "@/lib/i18n/guest";
import { GUEST_EXTRA } from "@/lib/i18n/guestExtra";
import { MoreSections, names, type InvitationData } from "../InvitationView";
import MusicPlayer from "../MusicPlayer";
import Countdown from "../Countdown";
import RsvpButtons from "../RsvpButtons";
import CahayaEntrance from "./CahayaEntrance";
import CahayaMotion from "./CahayaMotion";
import { BISMILLAH, CahayaDefs, DOA, Door, LeafShadows, VERSE_AR, VERSE_TR, Wreath } from "./CahayaParts";
import "./cahaya-akad.css";

const WORDS = {
  id: {
    salam: "Assalamu'alaikum Warahmatullahi Wabarakatuh",
    intro: "Dengan memohon rahmat dan ridha Allah Subhanahu wa Ta'ala, kami bermaksud menyelenggarakan pernikahan putra-putri kami.",
    verse: "QS. Ar-Rum: 21", when: "Waktu & Tempat", rsvp: "Konfirmasi Kehadiran",
    doa: "Doa untuk Pengantin", doaLatin: "Baarakallahu laka wa baaraka 'alaika wa jama'a bainakumaa fii khair",
    doaMeaning: "Semoga Allah memberkahimu di waktu bahagia dan memberkahimu di waktu susah, serta mempersatukan kalian berdua dalam kebaikan.",
    doaSource: "HR. Abu Dawud", closing: "Wassalamu'alaikum Warahmatullahi Wabarakatuh",
  },
  en: {
    salam: "Assalamu'alaikum Warahmatullahi Wabarakatuh",
    intro: "Seeking the grace and blessing of Allah, we joyfully invite you to the wedding of our children.",
    verse: "Surah Ar-Rum: 21", when: "When & Where", rsvp: "Kindly Reply",
    doa: "A Prayer for the Couple", doaLatin: "Baarakallahu laka wa baaraka 'alaika wa jama'a bainakumaa fii khair",
    doaMeaning: "May Allah bless you in good times and in hard times, and unite you both in goodness.",
    doaSource: "Abu Dawud", closing: "Wassalamu'alaikum Warahmatullahi Wabarakatuh",
  },
} as const;

const delay = (s: string) => ({ ["--d" as string]: s }) as CSSProperties;

function Arch({ title, date, time, venue, address, route, d }: {
  title: string; date: string | null; time: string | null; venue: string; address: string; route: string | null; d: InvitationData;
}) {
  const t = guestT(d.locale);
  return (
    <div className="ca-arch">
      <h3>{title}</h3>
      {date ? <p className="ca-when"><time dateTime={date}>{formatTanggal(date, true, d.locale)}</time></p> : <p className="ca-when">{t.tba}</p>}
      {time && <p className="ca-time">{t.at(formatJam(time, d.locale), tzAbbr(d.timezone))}</p>}
      <p className="ca-where">{venue || t.venueTba}</p>
      {address && <p className="ca-addr">{address}</p>}
      {route && <a className="ca-link" href={route} target="_blank" rel="noopener noreferrer">{t.route}</a>}
    </div>
  );
}

function Content({ d, mode, token }: { d: InvitationData; mode: "live" | "preview"; token?: string }) {
  const w = WORDS[d.locale];
  const t = guestT(d.locale);
  const x = GUEST_EXTRA[d.locale];
  const e = d.extras;
  const [bride, groom] = names(d);
  const brideFull = e.brideFull || bride, groomFull = e.groomFull || groom;
  return (
    <CahayaMotion>
      <div className="ca-sky" aria-hidden="true" />
      <LeafShadows />
      <main className="ca-main">
        <section className="ca-hero">
          <svg className="ca-window" viewBox="-60 -60 120 120" aria-hidden="true"><use href="#ca-star" stroke="currentColor" strokeWidth="7" /></svg>
          <p className="ca-arabic ca-bismillah" lang="ar" dir="rtl" data-ca>{BISMILLAH}</p>
          <p className="ca-salam" data-ca style={delay(".3s")}>{e.opening || w.salam}</p>
          <div className="ca-rule" data-ca style={delay(".5s")} aria-hidden="true"><svg viewBox="-60 -60 120 120"><use href="#ca-star" stroke="currentColor" strokeWidth="8" /></svg></div>
          <p className="ca-p" data-ca style={delay(".6s")}>{d.greeting || w.intro}</p>
        </section>

        <section className="ca-section ca-couple" aria-label={d.coupleLabel}>
          <div data-ca><Wreath a={bride} b={groom} /></div>
          <div data-ca><p className="ca-name">{brideFull}</p></div>
          {e.brideParents && <p className="ca-parents" data-ca>{e.brideParents}</p>}
          {groomFull && <>
            <p className="ca-and" data-ca aria-hidden="true">&amp;</p>
            <div data-ca><p className="ca-name">{groomFull}</p></div>
            {e.groomParents && <p className="ca-parents" data-ca>{e.groomParents}</p>}
          </>}
        </section>

        <section className="ca-section" aria-label={w.verse}>
          <p className="ca-arabic ca-verse" lang="ar" dir="rtl">
            {VERSE_AR.map((line, i) => <span key={i} data-ca style={delay(`${i * 0.7}s`)}>{line}{i < VERSE_AR.length - 1 ? " " : ""}</span>)}
          </p>
          <p className="ca-trans">
            {VERSE_TR[d.locale].map((line, i) => <span key={i} data-ca style={delay(`${2 + i * 0.6}s`)}>{line} </span>)}
          </p>
          <p className="ca-cite" data-ca style={delay("3.6s")}>{w.verse}</p>
        </section>

        <section className="ca-section" aria-label={w.when}>
          <h2 data-ca>{w.when}</h2>
          <div className="ca-arches">
            {e.akad.enabled && (
              <div data-ca><Arch d={d} title={x.akad} date={e.akad.date || d.eventDate} time={e.akad.time || null} venue={e.akad.venue} address={e.akad.address} route={d.akadRouteUrl} /></div>
            )}
            <div data-ca style={delay(".25s")}><Arch d={d} title={x.reception} date={d.eventDate} time={d.eventTime} venue={d.venueName} address={d.address} route={d.routeUrl} /></div>
          </div>
          {d.countdown && (
            <div className="ca-count" data-ca>
              <Countdown target={d.countdown} offsetMin={d.tzOffsetMin} units={x.units} started={x.started} />
              {d.calendarUrl && <a className="ca-link" href={d.calendarUrl} target="_blank" rel="noopener noreferrer">{x.saveDate}</a>}
            </div>
          )}
        </section>

        <section className="ca-section" aria-label={w.rsvp}>
          <div className="ca-card" data-ca>
            <h2>{w.rsvp}</h2>
            <p className="ca-dear">{t.dear}<b>{d.salutation}</b></p>
            <p className="ca-p ca-small-p">{t.confirm}</p>
            <RsvpButtons mode={mode} token={token} initial={d.rsvp} locale={d.locale} />
          </div>
          <div className="ca-card" data-ca>
            <h2>{w.doa}</h2>
            <p className="ca-arabic ca-doa" lang="ar" dir="rtl">{DOA}</p>
            <p className="ca-latin">{w.doaLatin}</p>
            <p className="ca-p ca-small-p">&ldquo;{w.doaMeaning}&rdquo;</p>
            <p className="ca-cite">{w.doaSource}</p>
          </div>
        </section>

        <div className="ca-more"><MoreSections d={d} mode={mode} token={token} showProfile={false} skipCountdown skipAkad /></div>

        <section className="ca-section ca-end" data-ca aria-label={w.closing}>
          <p className="ca-salam">{w.closing}</p>
          <p className="ca-sign">{bride}{groom && <> <span className="ca-amp">&amp;</span> {groom}</>}</p>
          <div className="ca-stage-sm" aria-hidden="true"><Door small /></div>
        </section>
      </main>
      {d.musicUrl && <MusicPlayer src={d.musicUrl} labelOn={x.musicOn} labelOff={x.musicOff} />}
    </CahayaMotion>
  );
}

/** Sampul untuk tamu yang belum membuka undangan (halaman /u/[token]). */
export function CahayaAkadCover({ token, couple, salutation, locale }: { token: string; couple: readonly [string, string]; salutation: string; locale: Locale }) {
  return (
    <div className="theme-cahaya" lang={locale}>
      <CahayaDefs />
      <CahayaEntrance couple={couple} salutation={salutation} locale={locale} token={token} />
    </div>
  );
}

export default function CahayaAkadInvitation({ data: d, mode, token }: { data: InvitationData; mode: "live" | "preview"; token?: string }) {
  const content = <Content d={d} mode={mode} token={token} />;
  return (
    <div className="theme-cahaya" lang={d.locale} data-preview={mode === "preview" ? "" : undefined}>
      <CahayaDefs />
      {mode === "preview"
        ? <CahayaEntrance couple={names(d)} salutation={d.salutation} locale={d.locale}>{content}</CahayaEntrance>
        : content}
    </div>
  );
}
