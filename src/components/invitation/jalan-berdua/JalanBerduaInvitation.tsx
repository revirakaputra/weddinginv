// Tema Jalan Berdua: lukisan taman dengan jalan menuju pendopo. Mobil pengantin menjauh di jalan, lalu nama ditulis
// dengan pena. Isi dari data pesanan; foto memakai galeri bersama tema foto (dalam bingkai sapuan kuas). Tanpa foto /
// video / rekening / cerita: bagiannya hilang. Gambar, mobil, dan data huruf dibuat sendiri (lihat README).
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
import JalanStage from "./JalanStage";
import "./jalan-berdua.css";

const IMG = (f: string) => `/themes/jalan-berdua/${f}.webp`;

const WORDS = {
  id: {
    label: "Undangan pernikahan", dear: "Kepada Yth.", open: "Buka undangan", skip: "Lewati",
    family: "Bersama keluarga besar kami", invite: "mengundang Anda ikut mengantar awal perjalanan kami",
    road: "Kehadiran Anda membuat perjalanan ini lebih berarti.", reply: "Kabari kehadiran Anda",
    salam: "Assalamu’alaikum warahmatullahi wabarakatuh", hello: "Dengan penuh syukur",
    intro: "Dengan memohon rahmat Allah SWT, kami mengundang Anda di hari pernikahan kami.",
    introPlain: "Dengan penuh sukacita, kami mengundang Anda di hari pernikahan kami.",
    toward: "Menuju hari bahagia", photos: "Sebelum hari itu", video: "Video prewedding", story: "Cerita kami",
    play: "Putar video", failed: "Videonya belum bisa diputar.", rsvp: "Kabari kami", rsvpAsk: "Apakah Anda bisa hadir?",
    gift: "Amplop digital", giftBody: "Doa Anda sudah menjadi hadiah. Kalau ingin menitipkan tanda kasih, bisa lewat rekening ini.",
    thanks: "Terima kasih sudah ikut mengantar kami. Sampai jumpa di hari bahagia.", bye: "Wassalamu’alaikum warahmatullahi wabarakatuh",
    replay: "Putar ulang dari awal", car: "Mobil pengantin dengan papan Baru Menikah",
    scene: "Lukisan taman dengan jalan berkelok menuju pendopo di kaki gunung", pend: "Lukisan pendopo di antara pohon kelapa dan bugenvil",
    verse: "QS. Ar-Rum: 21",
    quote: "Dan di antara tanda-tanda (kebesaran)-Nya ialah Dia menciptakan pasangan-pasangan untukmu dari jenismu sendiri, agar kamu cenderung dan merasa tenteram kepadanya, dan Dia menjadikan diantaramu rasa kasih dan sayang.",
  },
  en: {
    label: "Wedding invitation", dear: "Dear", open: "Open invitation", skip: "Skip",
    family: "Together with our families", invite: "we invite you to see us off at the start of our journey",
    road: "Your presence makes this journey all the more meaningful.", reply: "Let us know you're coming",
    salam: "Assalamu’alaikum warahmatullahi wabarakatuh", hello: "With grateful hearts",
    intro: "Seeking the grace of Allah, we invite you to our wedding day.",
    introPlain: "With great joy, we invite you to our wedding day.",
    toward: "Counting down to the day", photos: "Before the day", video: "Prewedding video", story: "Our story",
    play: "Play video", failed: "The video can't play right now.", rsvp: "Let us know", rsvpAsk: "Will you be able to join us?",
    gift: "Digital gift", giftBody: "Your prayers are already a gift. If you'd like to send a token of love, you can use this account.",
    thanks: "Thank you for seeing us off. See you on our happy day.", bye: "Wassalamu’alaikum warahmatullahi wabarakatuh",
    replay: "Replay from the start", car: "Wedding car with a Just Married sign",
    scene: "Painting of a garden with a winding road to a pavilion at the foot of a mountain", pend: "Painting of a pavilion among coconut palms and bougainvillea",
    verse: "Surah Ar-Rum: 21",
    quote: "And of His signs is that He created for you from yourselves mates that you may find tranquillity in them; and He placed between you affection and mercy.",
  },
} as const;

/** Tulisan yang muncul huruf demi huruf; kata tidak terputus. Teks utuhnya untuk pembaca layar. */
function Tulis({ as: Tag = "p", className, t, text, href, children }: { as?: "p" | "a"; className?: string; t: number; text: string; href?: string; children?: React.ReactNode }) {
  const kata = (s: string) => s.split(/(\s+)/).map((k, i) => (!k.trim() ? (k ? " " : "") : (
    <span key={i} className="hf" aria-hidden="true">{[...k].map((c, j) => <i key={j}>{c}</i>)}</span>
  )));
  return (
    <Tag className={`tulis${className ? " " + className : ""}`} data-t={t} href={href}>
      {children}{kata(text)}<span className="baca">{text}</span>
    </Tag>
  );
}

/** Kota dari baris alamat terakhir: "…, Jakarta Selatan 12410" menjadi "Jakarta Selatan". */
function kota(address: string) {
  const baris = address.split(/\n/).map((s) => s.trim()).filter(Boolean).pop() ?? "";
  return (baris.split(",").map((s) => s.trim()).filter(Boolean).pop() ?? "").replace(/\s*\d{5}$/, "");
}

type Info = { a: string; b: string; locale: Locale; salutation: string; date: string | null; time: string | null; timezone: string; venue: string; address: string };

/** Bagian pertama: lukisan, mobil, sampul, dan tulisan di langit. Sama persis di sampul tamu dan di halaman. */
function Panggung({ i, start }: { i: Info; start: "kunci" | "selesai" }) {
  const w = WORDS[i.locale], t = guestT(i.locale);
  const city = kota(i.address);
  return (
    <section className="panggung" id="awal" aria-label={w.label}>
      <img className="latar" src={IMG("latar")} alt={w.scene} fetchPriority="high" />
      <div className="mobil" id="jb-mobil"><div className="goyang" id="jb-goyang">
        <img src={IMG("mobil")} alt={w.car} />
        <div className="cadar"><img id="jb-cadar" src={IMG("cadar")} alt="" /></div>
      </div></div>
      <img className="kiri" src={IMG("kiri")} alt="" /><img className="kanan" src={IMG("kanan")} alt="" />
      <img className="atas" src={IMG("atas")} alt="" />
      <div id="jb-sampul" hidden={start === "selesai"}>
        <p className="a">{w.label}</p>
        <p className="k">{w.dear}</p><p className="t">{i.salutation}</p>
        <button type="button" className="tbl" id="jb-buka">{w.open}</button>
      </div>
      <div className="langit" id="jb-langit">
        <Tulis className="pem" t={450} text={w.family} />
        <svg className="nama" role="img" aria-label={i.b ? `${i.a} & ${i.b}` : i.a} />
        <Tulis className="ajak" t={800} text={w.invite} />
        {i.date && <Tulis className="tgl" t={800} text={formatTanggal(i.date, true, i.locale)} />}
        {i.time && <Tulis className="pkl" t={450} text={t.at(formatJam(i.time, i.locale), tzAbbr(i.timezone))} />}
        {i.venue && (
          <p className="tmp tulis" data-t={500}>
            <b>{i.venue.split(/(\s+)/).map((k, n) => (!k.trim() ? " " : <span key={n} className="hf" aria-hidden="true">{[...k].map((c, j) => <i key={j}>{c}</i>)}</span>))}</b>
            {city.split(/(\s+)/).map((k, n) => (!k.trim() ? " " : <span key={n} className="hf" aria-hidden="true">{[...k].map((c, j) => <i key={j}>{c}</i>)}</span>))}
            <span className="baca">{city ? `${i.venue}, ${city}` : i.venue}</span>
          </p>
        )}
      </div>
      <div className="terang" id="jb-terang" />
      <div className="jalan"><Tulis t={1000} text={w.road} /><Tulis as="a" t={450} href="#rsvp" text={w.reply} /></div>
      <button type="button" id="jb-lewati">{w.skip}</button>
    </section>
  );
}

function Words({ text }: { text: string }) {
  return <>{text.split(" ").map((k, i) => <span key={i}><span style={{ whiteSpace: "nowrap" }}>{k}</span>{" "}</span>)}</>;
}

function Content({ d, mode, token }: { d: InvitationData; mode: "live" | "preview"; token?: string }) {
  const w = WORDS[d.locale];
  const t = guestT(d.locale);
  const x = GUEST_EXTRA[d.locale];
  const e = d.extras;
  const [bride, groom] = names(d);
  const islamic = /assalam/i.test(e.opening || "");
  const photos = sinemaPhotos(d);
  const ev = (label: string, date: string | null, time: string | null, venue: string, address: string, route: string | null, last: boolean) => (
    <div className="papan" data-n="">
      <h3>{label}</h3>
      <p className="jam">{time ? t.at(formatJam(time, d.locale), tzAbbr(d.timezone)) : t.tba}</p>
      <p>{date ? formatTanggal(date, true, d.locale) : t.tba}</p>
      <p className="tpt">{venue || t.venueTba}</p>
      {address && <p className="k2" style={{ whiteSpace: "pre-line" }}>{address}</p>}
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
      <section id="mempelai" className="is" aria-label={x.couple}>
        <img className="tangkai" data-n="" src={IMG("tangkai")} alt="" />
        <h2 data-n="">{e.opening || (islamic ? w.salam : w.hello)}</h2>
        <p className="is1" data-n="">{d.greeting || (islamic ? w.intro : w.introPlain)}</p>
        <div className="org" data-n=""><h3><Words text={e.brideFull || bride} /></h3>{e.brideParents && <p style={{ whiteSpace: "pre-line" }}>{e.brideParents}</p>}</div>
        <p className="dan" data-n="">&amp;</p>
        <div className="org" data-n=""><h3><Words text={e.groomFull || groom} /></h3>{e.groomParents && <p style={{ whiteSpace: "pre-line" }}>{e.groomParents}</p>}</div>
        {islamic && <p className="kutip" data-n="">&ldquo;{w.quote}&rdquo;<cite>{w.verse}</cite></p>}
      </section>

      <section id="acara" className="is" aria-label={t.when}>
        <img className="pend" data-n="" src={IMG("pendopo")} alt={w.pend} />
        <h2 data-n="">{w.toward}</h2>
        {d.countdown ? <div id="jb-hitung" data-n=""><Countdown target={d.countdown} offsetMin={d.tzOffsetMin} units={x.units} started={x.started} /></div> : <div style={{ height: 30 }} />}
        {e.akad.enabled && ev(x.akad, e.akad.date || d.eventDate, e.akad.time || null, e.akad.venue, e.akad.address, d.akadRouteUrl, false)}
        {ev(e.akad.enabled ? x.reception : t.when, d.eventDate, d.eventTime, d.venueName, d.address, d.routeUrl, true)}
        {e.story.length > 0 && (
          <div className="papan cerita" data-n="">
            <h3>{w.story}</h3>
            <ol>{e.story.map((s, i) => <li key={i}><small>{s.date}</small><b>{s.title}</b>{s.text && <p>{s.text}</p>}</li>)}</ol>
          </div>
        )}
      </section>

      {(photos.length > 0 || d.video) && (
        <section id="foto" className="is" aria-label={w.photos}>
          {photos.length > 0 && <h2 data-n="">{w.photos}</h2>}
          {photos.map((p, i) => (
            <div key={i} data-n=""><div className={`lukis ${i % 2 ? "tegak" : "lebar"}`}><img src={p.url} alt="" data-fx={p.focusX} data-fy={p.focusY} loading="lazy" decoding="async" /></div></div>
          ))}
          {d.video && (
            <div className="vid" data-n="">
              <h3>{w.video}</h3>
              <SinemaVideo prefix="jb" video={d.video} poster={(photos[1] ?? photos[0])?.url ?? null} failedText={w.failed} playLabel={w.play} />
            </div>
          )}
          <img className="dahan r" src={IMG("dahan")} alt="" style={{ bottom: -64 }} />
        </section>
      )}

      <section id="rsvp" className="is" aria-label={w.rsvp}>
        <div className="papan" data-n="">
          <h2>{w.rsvp}</h2>
          <p className="k2">{w.rsvpAsk}</p>
          <p style={{ marginTop: 10 }}>{t.dear} <b style={{ fontWeight: 400, fontFamily: "var(--judul)", fontSize: 20 }}>{d.salutation}</b></p>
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
        <section id="amplop" className="is" aria-label={w.gift}>
          <img className="untai" src={IMG("untai")} alt="" />
          <h2 data-n="">{w.gift}</h2>
          <p data-n="">{w.giftBody}</p>
          {e.gifts.map((g, i) => (
            <div key={i} className="papan" data-n="">
              <p className="k2">{g.bank}</p><b>{g.number}</b>{g.holder && <p className="k2">{x.holder} {g.holder}</p>}
              <div className="salin"><CopyButton text={g.number} label={x.copy} done={x.copied} /></div>
            </div>
          ))}
        </section>
      )}

      <section id="tutup" aria-label={x.thanks}>
        <div className="panggung akhir">
          <img className="latar" src={IMG("latar")} alt="" />
          <div className="mobil" aria-hidden="true"><div className="goyang"><img src={IMG("mobil")} alt="" /><div className="cadar"><img src={IMG("cadar")} alt="" /></div></div></div>
          <div className="senja" />
          <div className="teks">
            <p data-n="">{w.thanks}</p>
            {islamic && <p data-n="" style={{ marginTop: 12 }}>{w.bye}</p>}
            <svg className="nama" role="img" data-n="" aria-label={groom ? `${bride} & ${groom}` : bride} />
          </div>
        </div>
        <div className="bawah">
          <img className="semak" src={IMG("semak")} alt="" />
          <button type="button" className="tbl" id="jb-ulang">{w.replay}</button>
        </div>
      </section>
      {d.musicUrl && <MusicPlayer src={d.musicUrl} labelOn={x.musicOn} labelOff={x.musicOff} />}
    </>
  );
}

/** Sampul untuk tamu yang belum membuka undangan: lukisan dan mobil; halaman isinya dimuat setelah dibuka. */
export function JalanBerduaCover({ token, couple, salutation, locale, eventDate, eventTime, timezone, venueName, address }: {
  token: string; couple: readonly [string, string]; salutation: string; locale: Locale; eventDate: string | null; eventTime: string | null; timezone: string; venueName: string; address: string;
}) {
  const [a, b] = couple;
  const info: Info = { a, b, locale, salutation, date: eventDate, time: eventTime, timezone, venue: venueName, address };
  return <JalanStage key="sampul" names={[a, b]} locale={locale} token={token} start="kunci" panggung={<Panggung i={info} start="kunci" />} />;
}

export default function JalanBerduaInvitation({ data: d, mode, token }: { data: InvitationData; mode: "live" | "preview"; token?: string }) {
  const [a, b] = names(d);
  const start = mode === "preview" ? "kunci" : "selesai";
  const info: Info = { a, b, locale: d.locale, salutation: d.salutation, date: d.eventDate, time: d.eventTime, timezone: d.timezone, venue: d.venueName, address: d.address };
  return (
    <JalanStage key="isi" names={[a, b]} locale={d.locale} start={start} panggung={<Panggung i={info} start={start} />}>
      <Content d={d} mode={mode} token={token} />
    </JalanStage>
  );
}
