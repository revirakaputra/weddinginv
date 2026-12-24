// Tema Sinema Kita: foto pasangan sendiri jadi latar penuh tiap bagian, dengan pasangan selalu di tengah layar
// (titik fokus dipilih pembeli). Pembuka foto diam, video prewedding dengan suara, RSVP, amplop, ucapan.
// Semua isi dari data pesanan. Tanpa foto, latar memakai warna lembut; tanpa video, bagian video tidak tampil.
import { formatJam, formatTanggal, tzAbbr, type Locale } from "@/lib/format";
import { guestT } from "@/lib/i18n/guest";
import { GUEST_EXTRA } from "@/lib/i18n/guestExtra";
import { slotPhotoIndex } from "@/lib/focus";
import { names, type InvitationData } from "../InvitationView";
import MusicPlayer from "../MusicPlayer";
import Countdown from "../Countdown";
import RsvpButtons from "../RsvpButtons";
import Wishes from "../Wishes";
import CopyButton from "../CopyButton";
import SinemaStage, { type Backdrop } from "./SinemaStage";
import SinemaOpening from "./SinemaOpening";
import SinemaVideo from "./SinemaVideo";
import { AR_RUM_21, Coupled, isLong, Sprig } from "./SinemaParts";
import "./sinema-kita.css";

const WORDS = {
  id: {
    soon: "Kami akan menikah", scroll: "Gulir", salam: "Assalamu'alaikum Wr. Wb.", verse: "QS. Ar-Rum : 21", toward: "Menuju hari bahagia",
    video: "Video prewedding", ourStory: "Cerita", ourStoryI: "kami", play: "Putar video", failed: "Videonya belum bisa diputar.",
    rsvp: "Konfirmasi kehadiran", rsvpTitle: "Hadir,", rsvpTitleI: "ya?", thanks: "Terima kasih", together: "Bersama keluarga, kami mengundang",
  },
  en: {
    soon: "We're getting married", scroll: "Scroll", salam: "Assalamu'alaikum Wr. Wb.", verse: "Surah Ar-Rum : 21", toward: "Counting down to the day",
    video: "Prewedding video", ourStory: "Our", ourStoryI: "story", play: "Play video", failed: "The video can't play right now.",
    rsvp: "Kindly reply", rsvpTitle: "Will you", rsvpTitleI: "join us?", thanks: "Thank you", together: "Together with our families, we invite you",
  },
} as const;

type Photo = { url: string; focusX: number; focusY: number };

/** Foto untuk tiap bagian: galeri, atau foto sampul lama bila galeri kosong. */
export function sinemaPhotos(d: Pick<InvitationData, "gallery" | "photoUrl" | "focusX" | "focusY">): Photo[] {
  if (d.gallery?.length) return d.gallery;
  return d.photoUrl ? [{ url: d.photoUrl, focusX: d.focusX, focusY: d.focusY }] : [];
}

function slotPhoto(photos: Photo[], slot: number): Photo | null {
  const i = slotPhotoIndex(slot, photos.length);
  return i < 0 ? null : photos[i];
}

function EventCard({ title, date, time, venue, address, route, d }: {
  title: string; date: string | null; time: string | null; venue: string; address: string; route: string | null; d: InvitationData;
}) {
  const t = guestT(d.locale);
  return (
    <div className="sk-card sk-ev" data-sk-in>
      <p className="sk-label">{title}</p>
      <p className="sk-day">{date ? <time dateTime={date}>{formatTanggal(date, true, d.locale)}</time> : t.tba}</p>
      {time && <p className="sk-time">{t.at(formatJam(time, d.locale), tzAbbr(d.timezone))}</p>}
      <p className="sk-venue">{venue || t.venueTba}</p>
      {address && <p className="sk-addr">{address}</p>}
      {route && <a className="sk-btn" href={route} target="_blank" rel="noopener noreferrer">{t.route}</a>}
    </div>
  );
}

function Content({ d, mode, token, photos }: { d: InvitationData; mode: "live" | "preview"; token?: string; photos: Photo[] }) {
  const w = WORDS[d.locale];
  const t = guestT(d.locale);
  const x = GUEST_EXTRA[d.locale];
  const e = d.extras;
  const [bride, groom] = names(d);
  const islamic = /assalam/i.test(e.opening || "");
  const video = d.video ?? null;
  const shortDate = d.eventDate ? d.eventDate.split("-").reverse().join(" · ") : null;

  const backdrops: Backdrop[] = [
    { scrim: "bottom" }, { scrim: "soft" }, { scrim: "top" }, { scrim: "bottom" }, { scrim: "deep", blur: true }, { scrim: "soft" }, { scrim: "bottom" },
  ].map((b, i) => {
    const p = slotPhoto(photos, i);
    return { url: p?.url ?? null, focusX: p?.focusX ?? 50, focusY: p?.focusY ?? 40, scrim: b.scrim as Backdrop["scrim"], blur: b.blur };
  });

  return (
    <SinemaStage backdrops={backdrops}>
      <main className="sk-main sk-col">
        <section className="sk-sec sk-bottom sk-hero" data-sk-slot="0">
          <div className="sk-text" data-sk-in>
            <p className="sk-kicker">{w.soon}</p>
            <h2 className={`sk-name${isLong(bride, groom) ? " sk-long" : ""}`}><Coupled a={bride} b={groom} /></h2>
            {shortDate && <p className="sk-date">{shortDate}</p>}
            <div className="sk-scroll" aria-hidden="true">{w.scroll}<span /></div>
          </div>
        </section>

        <section className="sk-sec sk-center" data-sk-slot="1" aria-label={x.couple}>
          <div className="sk-card" data-sk-in>
            <Sprig />
            {e.opening && <p className="sk-label">{e.opening}</p>}
            <p className="sk-p" style={{ marginTop: 12 }}>{d.greeting || w.together}</p>
            <hr className="sk-rule" />
            <p className="sk-person">{e.brideFull || bride}</p>
            {e.brideParents && <p className="sk-parents">{e.brideParents}</p>}
            {groom && <>
              <p className="sk-and" aria-hidden="true">&amp;</p>
              <p className="sk-person">{e.groomFull || groom}</p>
              {e.groomParents && <p className="sk-parents">{e.groomParents}</p>}
            </>}
          </div>
          {e.story.length > 0 && (
            <div className="sk-card" data-sk-in>
              <p className="sk-label">{x.story}</p>
              <ol className="sk-story">
                {e.story.map((s, i) => <li key={i}><small>{s.date}</small><b>{s.title}</b>{s.text && <p>{s.text}</p>}</li>)}
              </ol>
            </div>
          )}
        </section>

        <section className="sk-sec sk-top sk-quote" data-sk-slot="2">
          <div className="sk-text" data-sk-in>
            <Sprig />
            {islamic ? (
              <>
                <blockquote>&ldquo;{AR_RUM_21[d.locale]}&rdquo;</blockquote>
                <cite>{w.verse}</cite>
              </>
            ) : (
              <>
                <p className="sk-kicker">{w.soon}</p>
                <h2 className={`sk-name${isLong(bride, groom) ? " sk-long" : ""}`} style={{ fontSize: 48, margin: "8px 0" }}><Coupled a={bride} b={groom} /></h2>
              </>
            )}
          </div>
        </section>

        <section className="sk-sec sk-bottom" data-sk-slot="3" aria-label={t.when}>
          {d.countdown && (
            <div className="sk-text sk-count" data-sk-in>
              <p className="sk-label">{w.toward}</p>
              <Countdown target={d.countdown} offsetMin={d.tzOffsetMin} units={x.units} started={x.started} />
            </div>
          )}
          {e.akad.enabled && (
            <EventCard d={d} title={x.akad} date={e.akad.date || d.eventDate} time={e.akad.time || null} venue={e.akad.venue} address={e.akad.address} route={d.akadRouteUrl} />
          )}
          <EventCard d={d} title={e.akad.enabled ? x.reception : t.when} date={d.eventDate} time={d.eventTime} venue={d.venueName} address={d.address} route={d.routeUrl} />
          {(d.calendarUrl || e.livestreamUrl) && (
            <div className="sk-text" data-sk-in style={{ marginTop: 6 }}>
              {d.calendarUrl && <a className="sk-btn sk-soft" style={{ background: "rgba(255,255,255,.9)" }} href={d.calendarUrl} target="_blank" rel="noopener noreferrer">{x.saveDate}</a>}
              {e.livestreamUrl && <a className="sk-btn sk-soft" style={{ background: "rgba(255,255,255,.9)" }} href={e.livestreamUrl} target="_blank" rel="noopener noreferrer">{x.liveCta} ↗</a>}
            </div>
          )}
        </section>

        {video && (
          <section className="sk-sec sk-center" data-sk-slot="4" aria-label={w.video}>
            <div className="sk-text" data-sk-in>
              <Sprig />
              <p className="sk-kicker">{w.video}</p>
              <h2 className="sk-title">{w.ourStory} <i>{w.ourStoryI}</i></h2>
            </div>
            <div data-sk-in>
              <SinemaVideo video={video} poster={slotPhoto(photos, 4)?.url ?? null} failedText={w.failed} playLabel={w.play} />
            </div>
          </section>
        )}

        <section className="sk-sec sk-center" data-sk-slot="5" aria-label={w.rsvp}>
          <div className="sk-card" data-sk-in>
            <Sprig />
            <p className="sk-label">{w.rsvp}</p>
            <h2 className="sk-title">{w.rsvpTitle} <i>{w.rsvpTitleI}</i></h2>
            <p className="sk-dear">{t.dear}<b>{d.salutation}</b></p>
            <p className="sk-p" style={{ marginBottom: 12 }}>{t.confirm}</p>
            <RsvpButtons mode={mode} token={token} initial={d.rsvp} locale={d.locale} />
          </div>
          {e.gifts.length > 0 && (
            <div className="sk-card" data-sk-in>
              <p className="sk-label">{x.gift}</p>
              <p className="sk-p" style={{ marginTop: 10 }}>{x.giftBody}</p>
              {e.gifts.map((g, i) => (
                <div className="sk-acct" key={i}>
                  <div className="sk-bank">{g.bank}</div>
                  <div className="sk-no">{g.number}</div>
                  {g.holder && <div className="sk-holder">{x.holder} {g.holder}</div>}
                  <CopyButton text={g.number} label={x.copy} done={x.copied} />
                </div>
              ))}
            </div>
          )}
          {e.wishesEnabled && (
            <div className="sk-card" data-sk-in style={{ textAlign: "left" }}>
              <p className="sk-label" style={{ textAlign: "center" }}>{x.wishes}</p>
              <Wishes mode={mode} token={token} from={d.salutation} initial={d.wishes} locale={d.locale} />
            </div>
          )}
        </section>

        <section className="sk-sec sk-bottom sk-close" data-sk-slot="6" aria-label={w.thanks}>
          <div className="sk-text" data-sk-in>
            <Sprig />
            <p className="sk-p" style={{ maxWidth: 340, margin: "0 auto" }}>{x.thanksBody}</p>
            {islamic && <p className="sk-kicker" style={{ marginTop: 18 }}>Wassalamu&apos;alaikum Wr. Wb.</p>}
            <p className="sk-kicker" style={{ marginTop: 18 }}>{w.thanks}</p>
            <h2 className={`sk-name${isLong(bride, groom) ? " sk-long" : ""}`}><Coupled a={bride} b={groom} /></h2>
          </div>
        </section>
      </main>
      {d.musicUrl && <MusicPlayer src={d.musicUrl} labelOn={x.musicOn} labelOff={x.musicOff} />}
    </SinemaStage>
  );
}

/** Sampul untuk tamu yang belum membuka undangan (halaman /u/[token]). */
export function SinemaKitaCover({ token, couple, salutation, locale, eventDate, photoFocus }: {
  token: string; couple: readonly [string, string]; salutation: string; locale: Locale; eventDate: string | null; photoFocus: { x: number; y: number } | null;
}) {
  return (
    <div className="theme-sinema" lang={locale}>
      <SinemaOpening couple={couple} salutation={salutation} locale={locale} token={token}
        date={eventDate ? formatTanggal(eventDate, true, locale) : null}
        photo={photoFocus ? { url: `/api/galeri/sampul/${encodeURIComponent(token)}`, focusX: photoFocus.x, focusY: photoFocus.y } : null} />
    </div>
  );
}

export default function SinemaKitaInvitation({ data: d, mode, token }: { data: InvitationData; mode: "live" | "preview"; token?: string }) {
  const photos = sinemaPhotos(d);
  const content = <Content d={d} mode={mode} token={token} photos={photos} />;
  return (
    <div className="theme-sinema" lang={d.locale} data-preview={mode === "preview" ? "" : undefined}>
      {mode === "preview"
        ? <SinemaOpening couple={names(d)} salutation={d.salutation} locale={d.locale} photo={photos[0] ?? null}
            date={d.eventDate ? formatTanggal(d.eventDate, true, d.locale) : null}>{content}</SinemaOpening>
        : content}
    </div>
  );
}
