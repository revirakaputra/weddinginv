// Tema Sepucuk Surat: kartu vintage dalam amplop yang terbuka. Satu desain dalam enam warna (lihat warna.ts).
// Isi dari data pesanan. Foto memakai galeri bersama tema foto (ditampilkan hitam putih di oval); tanpa foto,
// oval berisi inisial dan bagian foto hilang. Tanpa video / rekening / cerita: bagiannya hilang.
import type { CSSProperties } from "react";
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
import SuratStage from "./SuratStage";
import Burung from "./Burung";
import { suratInitials, suratWarna } from "./warna";
import "./sepucuk-surat.css";

const WORDS = {
  id: {
    label: "Undangan pernikahan", salam: "Assalamu’alaikum warahmatullahi wabarakatuh", hello: "Dengan penuh syukur",
    intro: "Dengan memohon rahmat Allah SWT, kami mengantarkan surat ini untuk mengundang Bapak/Ibu/Saudara/i di hari pernikahan kami.",
    introPlain: "Dengan penuh sukacita, kami mengantarkan surat ini untuk mengundang Bapak/Ibu/Saudara/i di hari pernikahan kami.",
    toward: "Menuju hari bahagia", photos: "Potret kami", video: "Video prewedding", story: "Cerita kami",
    play: "Putar video", failed: "Videonya belum bisa diputar.", rsvp: "Kartu balasan", rsvpAsk: "Kabari kami, apakah Bapak/Ibu/Saudara/i bisa hadir?",
    gift: "Amplop digital", giftBody: "Doa Bapak/Ibu/Saudara/i sudah menjadi hadiah. Bila ingin menitipkan tanda kasih, bisa lewat rekening ini.",
    thanks: "Kehadiran dan doa Bapak/Ibu/Saudara/i akan kami simpan lama. Sampai jumpa di hari bahagia kami.",
    bye: "Wassalamu’alaikum warahmatullahi wabarakatuh", replay: "Putar ulang amplop", portrait: "Potret kedua mempelai",
    verse: "QS. Ar-Rum: 21",
    quote: "Dan di antara tanda-tanda (kebesaran)-Nya ialah Dia menciptakan pasangan-pasangan untukmu dari jenismu sendiri, agar kamu cenderung dan merasa tenteram kepadanya, dan Dia menjadikan diantaramu rasa kasih dan sayang.",
  },
  en: {
    label: "Wedding invitation", salam: "Assalamu’alaikum warahmatullahi wabarakatuh", hello: "With grateful hearts",
    intro: "Seeking the grace of Allah, we send you this letter to invite you to our wedding day.",
    introPlain: "With great joy, we send you this letter to invite you to our wedding day.",
    toward: "Counting down to the day", photos: "Our portraits", video: "Prewedding video", story: "Our story",
    play: "Play video", failed: "The video can't play right now.", rsvp: "Reply card", rsvpAsk: "Let us know if you can join us.",
    gift: "Digital gift", giftBody: "Your prayers are already a gift. If you'd like to send a token of love, you can use this account.",
    thanks: "We will treasure your presence and your prayers. See you on our happy day.",
    bye: "Wassalamu’alaikum warahmatullahi wabarakatuh", replay: "Replay the envelope", portrait: "Portrait of the couple",
    verse: "Surah Ar-Rum: 21",
    quote: "And of His signs is that He created for you from yourselves mates that you may find tranquillity in them; and He placed between you affection and mercy.",
  },
} as const;

/** "Minggu" | "20" | "Juni 2027" dari tanggal YYYY-MM-DD (tanpa geser zona waktu). */
function dateParts(iso: string, locale: Locale) {
  const d = new Date(`${iso}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return null;
  const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "id-ID", { timeZone: "UTC", ...o }).format(d);
  return { weekday: f({ weekday: "long" }), day: f({ day: "numeric" }), month: `${f({ month: "long" })} ${f({ year: "numeric" })}` };
}

type Photo = { url: string; focusX: number; focusY: number };

/** Bagian pertama halaman. Amplop menyalin bagian ini, jadi isinya harus sama di sampul dan di halaman. */
function Kartu({ a, b, locale, eventDate, photo }: { a: string; b: string; locale: Locale; eventDate: string | null; photo: Photo | null }) {
  const w = WORDS[locale];
  const parts = eventDate ? dateParts(eventDate, locale) : null;
  return (
    <section className="kartu kt" id="ss-kartu">
      <p className="pem">{w.label}</p>
      <svg className="busur" data-b="nama" role="img" aria-label={b ? `${a} & ${b}` : a} />
      <div className="bing">
        {photo ? (
          <div className="oval"><img src={photo.url} alt={w.portrait} data-fx={photo.focusX} data-fy={photo.focusY} decoding="async" /></div>
        ) : (
          <div className="oval kosong" aria-hidden="true"><b>{suratInitials(a, b, locale)}</b></div>
        )}
        <svg viewBox="-110 -110 220 260" aria-hidden="true"><use href="#ss-karangan" x="-110" y="-110" width="220" height="260" /></svg>
      </div>
      {parts && <p className="tgl"><span>{parts.weekday}</span><b>{parts.day}</b><span>{parts.month}</span></p>}
      <div className="gulir" aria-hidden="true">
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d="M10 3v13M5 11.5l5 5 5-5" /></svg>
      </div>
    </section>
  );
}

const Tangkai = ({ style, n = true }: { style?: CSSProperties; n?: boolean }) => (
  <svg className="ss-tk" data-n={n ? "" : undefined} aria-hidden="true" style={style}><use href="#ss-tangkai" /></svg>
);

function Words({ text }: { text: string }) {
  // Nama panjang hanya patah di antara kata.
  return <>{text.split(" ").map((k, i) => <span key={i}><span style={{ whiteSpace: "nowrap" }}>{k}</span>{" "}</span>)}</>;
}

function Content({ d, mode, token, photos }: { d: InvitationData; mode: "live" | "preview"; token?: string; photos: Photo[] }) {
  const w = WORDS[d.locale];
  const t = guestT(d.locale);
  const x = GUEST_EXTRA[d.locale];
  const e = d.extras;
  const [bride, groom] = names(d);
  const islamic = /assalam/i.test(e.opening || "");
  const ev = (label: string, date: string | null, time: string | null, venue: string, address: string, route: string | null, last: boolean) => (
    <div className="lbr" data-n="">
      <svg className="busur" data-b="label" data-label={label} role="img" aria-label={label} />
      <Tangkai n={false} />
      <p className="jam">{time ? t.at(formatJam(time, d.locale), tzAbbr(d.timezone)) : t.tba}</p>
      <p>{date ? formatTanggal(date, true, d.locale) : t.tba}</p>
      <p className="tpt">{venue || t.venueTba}</p>
      {address && <p className="k2" style={{ marginTop: 0, whiteSpace: "pre-line" }}>{address}</p>}
      {(route || (last && (d.calendarUrl || e.livestreamUrl))) && (
        <div className="aksi">
          {route && <a className="tbl" href={route} target="_blank" rel="noopener noreferrer">{t.route}</a>}
          {last && d.calendarUrl && <a className="tbl tipis" href={d.calendarUrl} target="_blank" rel="noopener noreferrer">{x.saveDate}</a>}
          {last && e.livestreamUrl && <a className="tbl tipis" href={e.livestreamUrl} target="_blank" rel="noopener noreferrer">{x.liveCta} ↗</a>}
        </div>
      )}
    </div>
  );

  return (
    <>
      <Kartu a={bride} b={groom} locale={d.locale} eventDate={d.eventDate} photo={photos[0] ?? null} />

      <section id="mempelai" className="kt" aria-label={x.couple}>
        <Tangkai />
        <h2 data-n="">{e.opening || (islamic ? w.salam : w.hello)}</h2>
        <p className="is1" data-n="">{d.greeting || (islamic ? w.intro : w.introPlain)}</p>
        <div className="org" data-n=""><h3><Words text={e.brideFull || bride} /></h3>{e.brideParents && <p style={{ whiteSpace: "pre-line" }}>{e.brideParents}</p>}</div>
        <p className="dan" data-n="">&amp;</p>
        <div className="org" data-n=""><h3><Words text={e.groomFull || groom} /></h3>{e.groomParents && <p style={{ whiteSpace: "pre-line" }}>{e.groomParents}</p>}</div>
        {islamic && <p className="kutip" data-n="">&ldquo;{w.quote}&rdquo;<cite>{w.verse}</cite></p>}
      </section>

      <section id="acara" className="mj" aria-label={t.when}>
        <h2 data-n="">{w.toward}</h2>
        {d.countdown ? <div id="ss-hitung" data-n=""><Countdown target={d.countdown} offsetMin={d.tzOffsetMin} units={x.units} started={x.started} /></div> : <div style={{ height: 30 }} />}
        {e.akad.enabled && ev(x.akad, e.akad.date || d.eventDate, e.akad.time || null, e.akad.venue, e.akad.address, d.akadRouteUrl, false)}
        {ev(e.akad.enabled ? x.reception : t.when, d.eventDate, d.eventTime, d.venueName, d.address, d.routeUrl, true)}
        {e.story.length > 0 && (
          <div className="lbr cerita" data-n="">
            <h3>{w.story}</h3>
            <ol>{e.story.map((s, i) => <li key={i}><small>{s.date}</small><b>{s.title}</b>{s.text && <p>{s.text}</p>}</li>)}</ol>
          </div>
        )}
      </section>

      {(photos.length > 0 || d.video) && (
        <section id="foto" className="kt" aria-label={w.photos}>
          {photos.length > 0 && <h2 data-n="">{w.photos}</h2>}
          {photos.map((p, i) => (
            <div key={i} className="ob" data-n=""><div className="oval"><img src={p.url} alt="" data-fx={p.focusX} data-fy={p.focusY} loading="lazy" decoding="async" /></div></div>
          ))}
          {d.video && (
            <div className="lbr vid" data-n="" style={{ marginTop: photos.length ? 40 : 0 }}>
              <h3>{w.video}</h3>
              <SinemaVideo prefix="ss" video={d.video} poster={(photos[1] ?? photos[0])?.url ?? null} failedText={w.failed} playLabel={w.play} />
            </div>
          )}
          <Tangkai style={{ marginTop: 34 }} />
        </section>
      )}

      <section id="rsvp" className="mj" aria-label={w.rsvp}>
        <div className="lbr" data-n="">
          <h2 style={{ fontSize: 31 }}>{w.rsvp}</h2>
          <p className="k2" style={{ marginTop: 8 }}>{w.rsvpAsk}</p>
          <p style={{ marginTop: 14 }}>{t.dear} <b style={{ fontWeight: 500 }}>{d.salutation}</b></p>
          <div className="rsvp-wrap"><RsvpButtons mode={mode} token={token} initial={d.rsvp} locale={d.locale} /></div>
          {e.wishesEnabled && (
            <div className="ucapan">
              <h3>{x.wishes}</h3>
              <Wishes mode={mode} token={token} from={d.salutation} initial={d.wishes} locale={d.locale} />
            </div>
          )}
        </div>
      </section>

      {e.gifts.length > 0 && (
        <section id="amplop" aria-label={w.gift}>
          <h2 data-n="">{w.gift}</h2>
          <p data-n="">{w.giftBody}</p>
          {e.gifts.map((g, i) => (
            <div key={i} className="rek">
              <div className="mini" data-m="">
                <img className="td" src={`/themes/sepucuk-surat/${suratWarna(d.theme)}/tutup-dalam.webp`} alt="" />
                <img src={`/themes/sepucuk-surat/${suratWarna(d.theme)}/amp-belakang.webp`} alt="" style={{ top: 0 }} />
                <div className="kr"><span>{g.bank}</span><b>{g.number}</b>{g.holder && <span>{x.holder} {g.holder}</span>}</div>
                <img src={`/themes/sepucuk-surat/${suratWarna(d.theme)}/amp-depan.webp`} alt="" style={{ top: 0 }} />
              </div>
              <div className="salin"><CopyButton text={g.number} label={x.copy} done={x.copied} /></div>
            </div>
          ))}
        </section>
      )}

      <section id="tutup" className="kt" aria-label={x.thanks}>
        <Burung warna={suratWarna(d.theme)} n={2} sisi="halaman" className="terbang" id="ss-pasangan" />
        <p data-n="">{w.thanks}</p>
        {islamic && <p data-n="" style={{ marginTop: 14 }}>{w.bye}</p>}
        <svg className="busur" data-b="nama" role="img" data-n="" aria-label={groom ? `${bride} & ${groom}` : bride} />
        <Tangkai />
      </section>
      {d.musicUrl && <MusicPlayer src={d.musicUrl} labelOn={x.musicOn} labelOff={x.musicOff} />}
    </>
  );
}

/** Sampul untuk tamu yang belum membuka undangan: amplop tertutup, kartunya ikut dirender di belakang. */
export function SepucukSuratCover({ token, theme, couple, salutation, locale, eventDate, photoFocus }: {
  token: string; theme: string; couple: readonly [string, string]; salutation: string; locale: Locale; eventDate: string | null; photoFocus: { x: number; y: number } | null;
}) {
  const [a, b] = couple;
  const photo = photoFocus ? { url: `/api/galeri/sampul/${encodeURIComponent(token)}`, focusX: photoFocus.x, focusY: photoFocus.y } : null;
  return (
    <SuratStage key="sampul" warna={suratWarna(theme)} locale={locale} names={[a, b]} salutation={salutation} stage token={token} replay={false}>
      <Kartu a={a} b={b} locale={locale} eventDate={eventDate} photo={photo} />
    </SuratStage>
  );
}

export default function SepucukSuratInvitation({ data: d, mode, token }: { data: InvitationData; mode: "live" | "preview"; token?: string }) {
  const photos = sinemaPhotos(d);
  const [a, b] = names(d);
  return (
    <SuratStage key="isi" warna={suratWarna(d.theme)} locale={d.locale} names={[a, b]} salutation={d.salutation} stage={mode === "preview"} replay={mode === "preview"}>
      <Content d={d} mode={mode} token={token} photos={photos} />
    </SuratStage>
  );
}
