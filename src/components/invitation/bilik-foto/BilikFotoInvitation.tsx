import type { CSSProperties } from "react";
import { formatTanggal, type Locale } from "@/lib/format";
import { guestT } from "@/lib/i18n/guest";
import { GUEST_EXTRA } from "@/lib/i18n/guestExtra";
import { InfoBlock, MoreSections, names, type InvitationData } from "../InvitationView";
import MusicPlayer from "../MusicPlayer";
import BilikEntrance, { BilikMotion } from "./BilikEntrance";
import { Booth, Strip, Vinyl, initial, longDate, shortDate } from "./BilikParts";
import { Camera, Print } from "../kamera-instan/InstanParts";
import "./bilik-foto.css";
import "../kamera-instan/kamera-instan.css";
import SlotEntrance from "../tuas-cinta/SlotEntrance";
import { Machine } from "../tuas-cinta/SlotParts";
import Slot3DView from "../tuas-cinta/Slot3DView";
import "../tuas-cinta/tuas-cinta.css";

// Kalimat khusus tema ini (ditulis sendiri untuk Bilik Foto).
const WORDS = {
  id: {
    invited: ["Kamu", "Diundang"], wedding: "Pernikahan", rsvp: "RSVP", rsvpTap: "ketuk untuk konfirmasi",
    details: "Detail Acara", story: "Kisah Kami", tap: "ketuk untuk melihat", song: "lagu kami",
    scroll: "Gulir ke bawah", withLove: "Dengan cinta,", seeYou: "Sampai jumpa di hari bahagia kami",
  },
  en: {
    invited: ["You're", "Invited"], wedding: "The wedding of", rsvp: "RSVP", rsvpTap: "tap to reply",
    details: "The Details", story: "Our Story", tap: "tap to see", song: "our song",
    scroll: "Scroll down", withLove: "With love,", seeYou: "We can't wait to celebrate with you",
  },
} as const;

const at = (t: string, extra?: Record<string, string | number>) => ({ ["--t" as string]: t, ...extra }) as CSSProperties;

function Card({ className, style, children, href, label }: { className: string; style: CSSProperties; children: React.ReactNode; href?: string; label?: string }) {
  return href
    ? <a href={href} className={`bf-card ${className}`} style={style} aria-label={label}>{children}</a>
    : <div className={`bf-card ${className}`} style={style}>{children}</div>;
}

function Content({ d, mode, token, variant }: { d: InvitationData; mode: "live" | "preview"; token?: string; variant: Variant }) {
  const w = WORDS[d.locale];
  const t = guestT(d.locale);
  const extra = GUEST_EXTRA[d.locale];
  const [bride, groom] = names(d);
  const date = longDate(d.eventDate);
  const strip = { photo: d.photoUrl, focusX: d.focusX, focusY: d.focusY, a: bride, b: groom, date: shortDate(d.eventDate), alt: t.photoAlt(d.coupleLabel) };
  const pic = d.photoUrl
    ? <img src={d.photoUrl} alt="" loading="lazy" decoding="async" style={{ objectPosition: `${d.focusX}% ${d.focusY}%` }} />
    : <span className="bf-mono" aria-hidden="true">{initial(bride)}<i>&amp;</i>{initial(groom)}</span>;
  const both = [bride, groom].filter(Boolean).join(" & ");
  const instant = variant === "instant" || variant === "slot";
  const heroReels: [string, string, string] = [initial(bride), "&", initial(groom) || "♡"];
  const keepsake = instant ? <Print state="done" {...strip} /> : <Strip state="done" {...strip} />;
  const hero = variant === "slot"
    ? <Machine reels={heroReels.map((value) => ({ value, spin: 0 })) as Parameters<typeof Machine>[0]["reels"]}><Slot3DView values={heroReels} interactive={false} /></Machine>
    : variant === "instant"
      ? <Camera a={bride} b={groom}><Print state="develop" {...strip} /></Camera>
      : <Booth><Strip state="develop" {...strip} /></Booth>;
  return (
    <BilikMotion>
      {/* Layar pertama sama dengan sampul: strip yang tadi tercetak kini fotonya muncul perlahan. */}
      <header className={`bf-cover bf-hero ${variant === "instant" ? "ki-cover" : variant === "slot" ? "tc-cover" : ""}`} data-bf>
        <div className="bf-top">
          <p className="bf-kicker">{t.kicker}</p>
          <h1 className="bf-names">
            <span>{bride}</span>
            {groom && <span className="bf-amp">&amp;</span>}
            {groom && <span>{groom}</span>}
          </h1>
        </div>
        {hero}
        <div className="bf-bottom">
          {date && <p className="bf-date"><time dateTime={d.eventDate ?? undefined}>{date}</time></p>}
          <p className="bf-scroll">{w.scroll}</p>
        </div>
      </header>

      {/* Amplop terbuka, lalu kartu-kartu tersebar seperti kolase di meja. */}
      <section className="bf-desk" data-bf aria-label={w.invited.join(" ")}>
        <div className="bf-envelope" aria-hidden="true"><span className="bf-flap" /><span className="bf-seal">{initial(bride)}{initial(groom)}</span></div>

        <Card className="bf-invite" style={at("1.1s", { "--r": "-7deg", "--fx": "18cqw", "--fy": "40cqw" })}>
          {pic}
          <p className="bf-invite-text"><span>{w.invited[0]}</span><span>{w.invited[1]}</span></p>
        </Card>

        <div className="bf-card bf-vinyl" style={at("1.25s", { "--r": "0deg", "--fx": "-26cqw", "--fy": "52cqw" })} aria-hidden="true">
          <Vinyl a={initial(bride)} b={initial(groom)} />
          <span className="bf-hand">{w.song}</span>
        </div>

        <div className={`bf-card bf-mini ${instant ? "ki-mini" : ""}`} style={at("1.4s", { "--r": "-4deg", "--fx": "37cqw", "--fy": "-20cqw" })}>
          {keepsake}
        </div>

        <Card className="bf-names-card" style={at("1.55s", { "--r": "4deg", "--fx": "-9cqw", "--fy": "0cqw" })}>
          <p className="bf-small">{w.wedding}</p>
          <p className="bf-script">{bride}{groom && <> <i>&amp;</i> {groom}</>}</p>
          {d.eventDate && <p className="bf-line">{formatTanggal(d.eventDate, true, d.locale)}</p>}
          {d.venueName && <p className="bf-small">{d.venueName}</p>}
        </Card>

        <Card className="bf-rsvp" href="#bf-info" label={`${w.rsvp}, ${w.rsvpTap}`} style={at("1.7s", { "--r": "-3deg", "--fx": "3cqw", "--fy": "-43cqw" })}>
          <span className="bf-tray" aria-hidden="true" />
          <span className="bf-env" aria-hidden="true">
            <span className="bf-script">{w.rsvp}</span>
            <span className="bf-wax">{initial(bride)}{initial(groom)}</span>
            <span className="bf-small">{w.rsvpTap}</span>
          </span>
        </Card>

        <Card className="bf-detail" href="#bf-info" label={`${w.details}, ${w.tap}`} style={at("1.85s", { "--r": "6deg", "--fx": "-31cqw", "--fy": "-41cqw" })}>
          <span className="bf-small">{w.tap}</span>
          <span className="bf-script">{w.details}</span>
          <span className="bf-hand">{initial(bride)} &amp; {initial(groom)}</span>
        </Card>

        <Card className="bf-polaroid" href="#bf-more" label={`${w.story}, ${w.tap}`} style={at("2s", { "--r": "-5deg", "--fx": "23cqw", "--fy": "-78cqw" })}>
          <span className="bf-pic">{pic}</span>
          <span className="bf-script">{w.story}</span>
        </Card>

        <p className="bf-sign bf-step" style={at("2.4s")}><span className="bf-small">{w.withLove}</span><span className="bf-script">{both}</span></p>
      </section>

      {(d.extras.opening || d.greeting) && (
        <section className="bf-welcome" data-bf>
          {d.extras.opening && <p className="bf-opening-line bf-step" style={at(".1s")}>{d.extras.opening}</p>}
          {d.greeting && <p className="bf-step" style={at(".35s")}>{d.greeting}</p>}
        </section>
      )}

      <section id="bf-info" className="bf-info" data-bf><InfoBlock d={d} mode={mode} token={token} /></section>
      <div id="bf-more" className="bf-more"><MoreSections d={d} mode={mode} token={token} /></div>

      <section className="bf-finale" data-bf aria-label={`${w.seeYou}, ${both}`}>
        <div className={`bf-finale-strip bf-step ${instant ? "ki-finale" : ""}`} style={at(".1s")} aria-hidden="true">{keepsake}</div>
        <p className="bf-finale-copy bf-step" style={at(".5s")}>{w.seeYou}</p>
        <p className="bf-script bf-step" style={at(".8s")} aria-hidden="true">{initial(bride)}{groom && <> <i>&amp;</i> {initial(groom)}</>}</p>
      </section>
      {d.musicUrl && <MusicPlayer src={d.musicUrl} labelOn={extra.musicOn} labelOff={extra.musicOff} />}
    </BilikMotion>
  );
}

export type Variant = "booth" | "instant" | "slot";
const themeClass = (v: Variant) => `theme-bilik ${v === "instant" ? "theme-instan" : v === "slot" ? "theme-tuas" : ""}`;

export function BilikFotoCover({ token, couple, salutation, locale, eventDate, variant = "booth" }: { token: string; couple: readonly [string, string]; salutation: string; locale: Locale; eventDate: string | null; variant?: Variant }) {
  return (
    <main className={themeClass(variant)} lang={locale}>
      {variant === "slot"
        ? <SlotEntrance {...{ token, couple, salutation, locale, eventDate }} date={longDate(eventDate)} />
        : <BilikEntrance {...{ token, couple, salutation, locale, variant }} date={longDate(eventDate)} stripDate={shortDate(eventDate)} />}
    </main>
  );
}

export default function BilikFotoInvitation({ data: d, mode, token, variant = "booth" }: { data: InvitationData; mode: "live" | "preview"; token?: string; variant?: Variant }) {
  const content = <Content d={d} mode={mode} token={token} variant={variant} />;
  return (
    <div className={themeClass(variant)} lang={d.locale} data-preview={mode === "preview" ? "" : undefined}>
      {mode === "preview" && variant === "slot"
        ? <SlotEntrance couple={names(d)} salutation={d.salutation} locale={d.locale} date={longDate(d.eventDate)} eventDate={d.eventDate}>{content}</SlotEntrance>
        : mode === "preview"
        ? <BilikEntrance variant={variant === "instant" ? "instant" : "booth"} couple={names(d)} salutation={d.salutation} locale={d.locale} date={longDate(d.eventDate)} stripDate={shortDate(d.eventDate)}>{content}</BilikEntrance>
        : content}
    </div>
  );
}
