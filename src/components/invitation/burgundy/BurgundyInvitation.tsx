// Tema Vintage Burgundy untuk halaman undangan (live & pratinjau) dan halaman sampul.
// Isi (data acara, RSVP, ucapan, musik, foto) sama persis dengan tema Klasik; hanya tampilan & animasi yang berbeda.
import "@fontsource/great-vibes/400.css";
import "@fontsource/montserrat/400.css";
import "@fontsource/montserrat/500.css";
import "@fontsource/montserrat/600.css";
import "./burgundy.css";
import { formatTanggal, paxLabel, type Locale } from "@/lib/format";
import { guestT } from "@/lib/i18n/guest";
import { GUEST_EXTRA } from "@/lib/i18n/guestExtra";
import { InfoBlock, MoreSections, names, type InvitationData } from "../InvitationView";
import MusicPlayer from "../MusicPlayer";
import DoorEntrance from "./DoorEntrance";
import ScrollReveal, { MaskText } from "./ScrollReveal";
import { BotanicalLayer, FallingPetals, GoldenParticles, ParallaxBackground } from "./layers";
import { BURGUNDY } from "./config";

const SKIP = { id: "Lewati", en: "Skip" } as const;
const SCROLL = { id: "Gulir ke bawah", en: "Scroll down" } as const;

function Hero({ d }: { d: InvitationData }) {
  const t = guestT(d.locale);
  const [a, b] = names(d);
  const pos = `${d.focusX}% ${d.focusY}%`;
  return (
    <header data-hero className="relative flex min-h-[100svh] flex-col items-center justify-center overflow-hidden px-6 pb-16 pt-20 text-center">
      <BotanicalLayer variant="page" className="pointer-events-none absolute inset-0" />
      <div className="relative z-[2] flex flex-col items-center">
        {d.photoUrl && (
          <div data-hero-photo className="mb-7 w-[min(62vw,17rem)] rounded-t-full border border-[#c49a58]/70 p-1.5 shadow-[0_24px_60px_rgba(0,0,0,0.45)]">
            <div className="aspect-[3/4] overflow-hidden rounded-t-full rounded-b-[20px]">
              <img src={d.photoUrl} alt={t.photoAlt(d.coupleLabel)} className="h-full w-full object-cover" style={{ objectPosition: pos }} />
            </div>
          </div>
        )}
        <p data-hero-item data-ls="0.38em" className="bd-kicker">{t.kicker}</p>
        <h1 className="mt-3 text-[#f5e6d3] drop-shadow-[0_3px_14px_rgba(0,0,0,0.55)]">
          <MaskText className="bd-script text-[3.4rem] leading-[1.1] sm:text-7xl lg:text-8xl">{a}</MaskText>
          {b && <MaskText className="bd-script text-3xl leading-none text-[#c49a58] sm:text-4xl">&amp;</MaskText>}
          {b && <MaskText className="bd-script text-[3.4rem] leading-[1.1] sm:text-7xl lg:text-8xl">{b}</MaskText>}
        </h1>
        <div data-hero-item className="bd-rule my-6 w-48" />
        {d.eventDate && (
          <p data-hero-item data-ls="0.25em" className="bd-serif text-lg uppercase tracking-[0.25em] text-[#ead6c4] sm:text-xl">
            {formatTanggal(d.eventDate, true, d.locale)}
          </p>
        )}
        {d.greeting && (
          <p data-hero-item className="bd-serif mx-auto mt-5 max-w-md whitespace-pre-line text-lg italic leading-relaxed text-[#ead6c4]">{d.greeting}</p>
        )}
        <p data-hero-item data-ls="0.3em" className="mt-10 animate-bounce text-[0.65rem] uppercase tracking-[0.3em] text-[#c49a58]" aria-hidden>
          {SCROLL[d.locale]} ↓
        </p>
      </div>
    </header>
  );
}

export default function BurgundyInvitation({ data: d, mode, token, continueId }: { data: InvitationData; mode: "live" | "preview"; token?: string; continueId: string }) {
  const t = guestT(d.locale);
  const x = GUEST_EXTRA[d.locale];
  const [a, b] = names(d);
  return (
    <div className="theme-burgundy" lang={d.locale}>
      <noscript>
        <style>{".bd-entrance{display:none!important}"}</style>
      </noscript>
      <ParallaxBackground />
      <div className="bd-layer" aria-hidden>
        <GoldenParticles />
        <FallingPetals />
      </div>

      <ScrollReveal id="bd-content">
        <Hero d={d} />
        <div data-sections>
          <section aria-label={t.recipient} className="mx-auto w-full max-w-xl px-5 pb-6">
            <div className="bd-glass rounded-[28px] px-5 py-8 sm:px-10">
              <InfoBlock d={d} mode={mode} token={token} />
            </div>
          </section>
          <MoreSections d={d} mode={mode} token={token} />
        </div>
        <div data-closing className="relative h-[40vh] overflow-hidden" aria-hidden>
          <BotanicalLayer variant="page" className="pointer-events-none absolute inset-0" />
        </div>
      </ScrollReveal>

      <DoorEntrance
        mode={mode === "live" ? "open" : "preview"}
        continueId={continueId}
        token={token}
        contentId="bd-content"
        kicker={t.kicker}
        names={[a, b]}
        dear={t.dear}
        salutation={d.salutation}
        pax={paxLabel(d.pax, d.locale)}
        openLabel={t.open}
        openingLabel={t.opening}
        skipLabel={SKIP[d.locale]}
        dialogLabel={t.kicker}
        cfg={BURGUNDY}
      />
      {d.musicUrl && <MusicPlayer src={d.musicUrl} labelOn={x.musicOn} labelOff={x.musicOff} />}
    </div>
  );
}

/** Halaman sampul tema Burgundy (link belum aktif di browser ini). Tidak memuat isi undangan. */
export function BurgundyCover({ token, names: [a, b], salutation, pax, locale, note }: { token: string; names: [string, string]; salutation: string; pax: number; locale: Locale; note: string }) {
  const t = guestT(locale);
  return (
    <main className="theme-burgundy" lang={locale}>
      <DoorEntrance
        mode="cover"
        continueId={token}
        token={token}
        kicker={t.kicker}
        names={[a, b]}
        dear={t.dear}
        salutation={salutation}
        pax={paxLabel(pax, locale)}
        openLabel={t.open}
        openingLabel={t.opening}
        skipLabel={SKIP[locale]}
        dialogLabel={t.kicker}
        note={note}
        cfg={BURGUNDY}
      />
    </main>
  );
}
