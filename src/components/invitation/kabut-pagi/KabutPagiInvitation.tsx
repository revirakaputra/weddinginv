// Tema Kabut Pagi: foto penuh yang terang dan diam, kabut putih di balik tulisan, intro singkat dengan nama yang
// muncul perlahan. Tanpa garis atau bingkai di tepi layar. Semua isi dari data pesanan; foto dan video memakai
// galeri bersama tema foto-penuh. Tanpa foto: latar kabut polos. Tanpa video / galeri / rekening: bagiannya hilang.
import { formatJam, formatTanggal, tzAbbr, type Locale } from "@/lib/format";
import { guestT } from "@/lib/i18n/guest";
import { GUEST_EXTRA } from "@/lib/i18n/guestExtra";
import { names, type InvitationData } from "../InvitationView";
import MusicPlayer from "../MusicPlayer";
import Countdown from "../Countdown";
import RsvpButtons from "../RsvpButtons";
import Wishes from "../Wishes";
import CopyButton from "../CopyButton";
import SinemaVideo from "../sinema-kita/SinemaVideo";
import { sinemaPhotos } from "../sinema-kita/SinemaKitaInvitation";
import KabutStage, { type KabutPhoto } from "./KabutStage";
import KabutIntro from "./KabutIntro";
import KabutGallery from "./KabutGallery";
import "./kabut-pagi.css";

const WORDS = {
  id: {
    soon: "Kami akan menikah", scroll: "Gulir", salam: "Assalamu’alaikum", hello: "Dengan penuh syukur",
    intro: "Dengan memohon rahmat dan ridho Allah SWT, kami mengundang Bapak/Ibu/Saudara/i untuk hadir di hari pernikahan kami.",
    introPlain: "Dengan penuh sukacita, kami mengundang Bapak/Ibu/Saudara/i untuk hadir di hari pernikahan kami.",
    verse: "QS. Ar-Rum: 21", day: "Hari bahagia", gallery: "Galeri", photo: "Foto", story: "Cerita kami", video: "Video prewedding",
    play: "Putar video", failed: "Videonya belum bisa diputar.", rsvp: "Konfirmasi kehadiran", gift: "Amplop digital",
    giftBody: "Doa restu sudah lebih dari cukup. Bila ingin memberi tanda kasih, bisa lewat rekening ini.",
    thanks: "Merupakan kebahagiaan bagi kami bila Bapak/Ibu/Saudara/i berkenan hadir dan memberi doa restu.",
  },
  en: {
    soon: "We're getting married", scroll: "Scroll", salam: "Assalamu’alaikum", hello: "With grateful hearts",
    intro: "Seeking the grace and blessing of Allah, we invite you to our wedding day.",
    introPlain: "With great joy, we invite you to celebrate our wedding day.",
    verse: "Surah Ar-Rum: 21", day: "The day", gallery: "Gallery", photo: "Photo", story: "Our story", video: "Prewedding video",
    play: "Play video", failed: "The video can't play right now.", rsvp: "Kindly reply", gift: "Digital gift",
    giftBody: "Your blessing is more than enough. If you'd like to give a token of love, you can use this account.",
    thanks: "It would make us very happy if you could join us and give your blessing.",
  },
} as const;

// QS. Ar-Rum: 21, terjemahan Kemenag (id) dan Saheeh International (en), dari paket quran-json.
const AR_RUM_21 = {
  id: "Dan di antara tanda-tanda (kebesaran)-Nya ialah Dia menciptakan pasangan-pasangan untukmu dari jenismu sendiri, agar kamu cenderung dan merasa tenteram kepadanya, dan Dia menjadikan diantaramu rasa kasih dan sayang. Sungguh, pada yang demikian itu benar-benar terdapat tanda-tanda (kebesaran Allah) bagi kaum yang berpikir.",
  en: "And of His signs is that He created for you from yourselves mates that you may find tranquillity in them; and He placed between you affection and mercy. Indeed in that are signs for a people who give thought.",
} as const;

/** Urutan latar. Pembuka, mempelai, dan penutup memakai foto pertama (foto wajah); sisanya bergilir. */
const SLOTS = ["intro", "open", "greet", "couple", "quote", "events", "gallery", "video", "rsvp", "gift", "close"] as const;
type Slot = (typeof SLOTS)[number];
const FACE: Slot[] = ["intro", "couple", "close"];

function layersFor(photos: KabutPhoto[]): (KabutPhoto | KabutPhoto[] | null)[] {
  let k = 0;
  return SLOTS.map((s) => {
    if (!photos.length) return null;
    if (s === "gallery") return photos.length > 1 ? photos : photos[0];
    if (FACE.includes(s) || photos.length === 1) return photos[0];
    const p = photos[1 + (k % (photos.length - 1))];
    k++;
    return p;
  });
}

const slot = (s: Slot) => SLOTS.indexOf(s);

export function KabutNames({ a, b }: { a: string; b: string }) {
  if (!b) return <>{a}</>;
  return <><span className="kp-n">{a}</span><i>&amp;</i><span className="kp-n">{b}</span></>;
}
export const kabutLong = (a: string, b: string) => a.length + b.length > 11;

function Content({ d, mode, token, photos }: { d: InvitationData; mode: "live" | "preview"; token?: string; photos: KabutPhoto[] }) {
  const w = WORDS[d.locale];
  const t = guestT(d.locale);
  const x = GUEST_EXTRA[d.locale];
  const e = d.extras;
  const [bride, groom] = names(d);
  const islamic = /assalam/i.test(e.opening || "");
  const long = kabutLong(bride, groom);
  const fullDate = d.eventDate ? formatTanggal(d.eventDate, true, d.locale) : null;
  const layers = layersFor(photos);
  const ev = (title: string, date: string | null, time: string | null, venue: string, address: string, route: string | null, last: boolean) => (
    <div className="kp-ev" data-kp-in>
      <h3>{title}</h3>
      <p className="kp-time">{date ? formatTanggal(date, true, d.locale) : t.tba}{time ? ` · ${t.at(formatJam(time, d.locale), tzAbbr(d.timezone))}` : ""}</p>
      <p><b>{venue || t.venueTba}</b>{address ? `\n${address}` : ""}</p>
      {(route || (last && (d.calendarUrl || e.livestreamUrl))) && (
        <div className="kp-actions">
          {route && <a className="kp-btn" href={route} target="_blank" rel="noopener noreferrer">{t.route}</a>}
          {last && d.calendarUrl && <a className="kp-btn kp-thin" href={d.calendarUrl} target="_blank" rel="noopener noreferrer">{x.saveDate}</a>}
          {last && e.livestreamUrl && <a className="kp-btn kp-thin" href={e.livestreamUrl} target="_blank" rel="noopener noreferrer">{x.liveCta} ↗</a>}
        </div>
      )}
    </div>
  );

  return (
    <KabutStage layers={layers}>
      <main className="kp-main">
        <section className="kp-sec kp-open" data-kp-slot={slot("open")}>
          <div>
            <p className="kp-small" data-kp-in>{w.soon}</p>
            <p className={`kp-name${long ? " kp-long" : ""}`} data-kp-in><KabutNames a={bride} b={groom} /></p>
            {fullDate && <p className="kp-date" data-kp-in>{fullDate}</p>}
          </div>
          <p className="kp-scroll" aria-hidden="true">{w.scroll}</p>
        </section>

        <section className="kp-sec kp-top kp-greet" data-kp-slot={slot("greet")}>
          <h2 data-kp-in>{e.opening || (islamic ? w.salam : w.hello)}</h2>
          <p data-kp-in>{d.greeting || (islamic ? w.intro : w.introPlain)}</p>
        </section>

        <section className="kp-sec kp-bottom kp-couple" data-kp-slot={slot("couple")} aria-label={x.couple}>
          {/* Pria di kiri, wanita di kanan, mengikuti posisi umum di foto berdua. */}
          <div className="kp-two" style={{ ["--kp-len" as string]: Math.max(7, ...[e.groomFull || groom, e.brideFull || bride].flatMap((n) => n.split(/\s+/)).map((x) => x.length)) }}>
            <div data-kp-in>
              <h3>{e.groomFull || groom}</h3>
              {e.groomParents && <p>{e.groomParents}</p>}
            </div>
            <i className="kp-vert" aria-hidden="true" />
            <div data-kp-in>
              <h3>{e.brideFull || bride}</h3>
              {e.brideParents && <p>{e.brideParents}</p>}
            </div>
          </div>
        </section>

        {islamic && (
          <section className="kp-sec kp-top kp-quote" data-kp-slot={slot("quote")}>
            <blockquote data-kp-in>&ldquo;{AR_RUM_21[d.locale]}&rdquo;</blockquote>
            <cite className="kp-small" data-kp-in>{w.verse}</cite>
          </section>
        )}

        <section className="kp-sec kp-dense" data-kp-slot={slot("events")} aria-label={t.when}>
          <div className="kp-sheet">
            <h2 data-kp-in>{w.day}</h2>
            {fullDate && <p data-kp-in style={{ marginTop: 8 }}>{fullDate}</p>}
            {d.countdown && <div className="kp-count" data-kp-in><Countdown target={d.countdown} offsetMin={d.tzOffsetMin} units={x.units} started={x.started} /></div>}
            {e.akad.enabled && <>
              <hr className="kp-rule" />
              {ev(x.akad, e.akad.date || d.eventDate, e.akad.time || null, e.akad.venue, e.akad.address, d.akadRouteUrl, false)}
            </>}
            <hr className="kp-rule" />
            {ev(e.akad.enabled ? x.reception : t.when, d.eventDate, d.eventTime, d.venueName, d.address, d.routeUrl, true)}
            {e.story.length > 0 && <>
              <hr className="kp-rule" />
              <div data-kp-in style={{ paddingTop: 22 }}>
                <h3 className="kp-story-h" style={{ fontFamily: "var(--kp-title)", fontWeight: 400, fontSize: 32, margin: 0 }}>{w.story}</h3>
                <ol className="kp-story">{e.story.map((s, i) => <li key={i}><small>{s.date}</small><b>{s.title}</b>{s.text && <p>{s.text}</p>}</li>)}</ol>
              </div>
            </>}
          </div>
        </section>

        {photos.length > 1 && (
          <section className="kp-sec kp-gallery" data-kp-slot={slot("gallery")} aria-label={w.gallery}>
            <div data-kp-in><KabutGallery photos={photos} slot={slot("gallery")} label={w.photo} /></div>
            <h2 data-kp-in>{w.gallery}</h2>
          </section>
        )}

        {d.video && (
          <section className="kp-sec kp-center" data-kp-slot={slot("video")} aria-label={w.video}>
            <h2 data-kp-in>{w.story}</h2>
            <p data-kp-in style={{ marginTop: 10 }}>{w.video}</p>
            <div data-kp-in>
              <SinemaVideo prefix="kp" video={d.video} poster={(layers[slot("video")] as KabutPhoto | null)?.url ?? null} failedText={w.failed} playLabel={w.play} />
            </div>
          </section>
        )}

        <section className="kp-sec kp-dense" data-kp-slot={slot("rsvp")} aria-label={w.rsvp}>
          <div className="kp-sheet">
            <h2 data-kp-in>{w.rsvp}</h2>
            <p className="kp-dear" data-kp-in>{t.dear}<b>{d.salutation}</b></p>
            <div className="kp-rsvp-btns" data-kp-in><RsvpButtons mode={mode} token={token} initial={d.rsvp} locale={d.locale} /></div>
            {e.wishesEnabled && (
              <div className="kp-wishes" data-kp-in>
                <h3 style={{ fontFamily: "var(--kp-title)", fontWeight: 400, fontSize: 28, margin: "0 0 8px" }}>{x.wishes}</h3>
                <Wishes mode={mode} token={token} from={d.salutation} initial={d.wishes} locale={d.locale} />
              </div>
            )}
          </div>
        </section>

        {e.gifts.length > 0 && (
          <section className="kp-sec kp-top kp-gift" data-kp-slot={slot("gift")} aria-label={w.gift}>
            <h2 data-kp-in>{w.gift}</h2>
            <p data-kp-in>{w.giftBody}</p>
            <hr className="kp-rule" style={{ marginTop: 16 }} />
            {e.gifts.map((g, i) => (
              <div key={i}>
                <div className="kp-acct" data-kp-in>
                  <div><span>{g.bank}</span><b>{g.number}</b>{g.holder && <span>{x.holder} {g.holder}</span>}</div>
                  <CopyButton text={g.number} label={x.copy} done={x.copied} />
                </div>
                <hr className="kp-rule" />
              </div>
            ))}
          </section>
        )}

        <section className="kp-sec kp-bottom kp-close" data-kp-slot={slot("close")} aria-label={x.thanks}>
          <p data-kp-in>{w.thanks}</p>
          <p className={`kp-name${long ? " kp-long" : ""}`} data-kp-in><KabutNames a={bride} b={groom} /></p>
          {islamic && <p className="kp-small" data-kp-in>Wassalamu’alaikum Wr. Wb.</p>}
        </section>
      </main>
      {d.musicUrl && <MusicPlayer src={d.musicUrl} labelOn={x.musicOn} labelOff={x.musicOff} />}
    </KabutStage>
  );
}

/** Sampul untuk tamu yang belum membuka undangan (halaman /u/[token]). */
export function KabutPagiCover({ token, couple, salutation, locale, eventDate, photoFocus }: {
  token: string; couple: readonly [string, string]; salutation: string; locale: Locale; eventDate: string | null; photoFocus: { x: number; y: number } | null;
}) {
  const [a, b] = couple;
  return (
    <div className="theme-kabut" lang={locale}>
      <KabutIntro names={<KabutNames a={a} b={b} />} long={kabutLong(a, b)} salutation={salutation} locale={locale} token={token}
        date={eventDate ? formatTanggal(eventDate, true, locale) : null}
        photo={photoFocus ? { url: `/api/galeri/sampul/${encodeURIComponent(token)}`, focusX: photoFocus.x, focusY: photoFocus.y } : null} />
    </div>
  );
}

export default function KabutPagiInvitation({ data: d, mode, token }: { data: InvitationData; mode: "live" | "preview"; token?: string }) {
  const photos = sinemaPhotos(d);
  const [a, b] = names(d);
  const content = <Content d={d} mode={mode} token={token} photos={photos} />;
  return (
    <div className="theme-kabut" lang={d.locale} data-preview={mode === "preview" ? "" : undefined}>
      {mode === "preview"
        ? <KabutIntro names={<KabutNames a={a} b={b} />} long={kabutLong(a, b)} salutation={d.salutation} locale={d.locale} photo={photos[0] ?? null}
            date={d.eventDate ? formatTanggal(d.eventDate, true, d.locale) : null}>{content}</KabutIntro>
        : content}
    </div>
  );
}
