// Komponen undangan yang SAMA dipakai halaman tamu dan pratinjau dashboard.
import { formatJam, formatTanggal, paxLabel, tzAbbr, type Locale } from "@/lib/format";
import { guestT } from "@/lib/i18n/guest";
import { BatikCorner, FloralCluster, GoldDivider } from "@/components/ornaments";
import RsvpButtons from "./RsvpButtons";
import type { Extras } from "@/lib/extras";
import { GUEST_EXTRA } from "@/lib/i18n/guestExtra";
import MusicPlayer from "./MusicPlayer";
import Countdown from "./Countdown";
import CopyButton from "./CopyButton";
import Wishes from "./Wishes";
import BurgundyInvitation from "./burgundy/BurgundyInvitation";
import MinangInvitation from "./minang/MinangInvitation";
import VelvetInvitation from "./velvet/VelvetInvitation";
import SakuraInvitation from "./sakura/SakuraInvitation";
import TamanKertasInvitation from "./taman-kertas/TamanKertasInvitation";
import MalamLenteraInvitation from "./malam-lentera/MalamLenteraInvitation";
import GapuraBaliInvitation from "./gapura-bali/GapuraBaliInvitation";
import WayangKulitInvitation from "./wayang-kulit/WayangKulitInvitation";
import PanggungInvitation from "./panggung/PanggungInvitation";
import BilikFotoInvitation from "./bilik-foto/BilikFotoInvitation";
import CahayaAkadInvitation from "./cahaya-akad/CahayaAkadInvitation";
import SinemaKitaInvitation from "./sinema-kita/SinemaKitaInvitation";
import KabutPagiInvitation from "./kabut-pagi/KabutPagiInvitation";
import SepucukSuratInvitation from "./sepucuk-surat/SepucukSuratInvitation";
import JalanBerduaInvitation from "./jalan-berdua/JalanBerduaInvitation";
import { isSuratTheme } from "./sepucuk-surat/warna";
import type { InvitationVideo } from "@/lib/gallery";
import MountainInvitation from "./mountain/MountainInvitation";
import type { Theme } from "@/lib/services";
import { styleVariables, type DesignStyle } from "@/lib/designStyle";

export type InvitationData = {
  packageCode: "klasik" | "potret";
  theme: Theme;
  style?: DesignStyle | null;
  brideName: string;
  groomName: string;
  coupleLabel: string;
  greeting: string;
  eventDate: string | null;
  eventTime: string | null;
  timezone: string;
  venueName: string;
  address: string;
  routeUrl: string | null;
  photoUrl: string | null;
  portraits?: { bride: string | null; groom: string | null };
  focusX: number;
  focusY: number;
  salutation: string;
  pax: number;
  rsvp: "belum" | "hadir" | "tidak";
  locale: Locale;
  extras: Extras;
  akadRouteUrl: string | null;
  countdown: string | null;
  tzOffsetMin: number;
  calendarUrl: string | null;
  musicUrl: string | null;
  wishes: { id: string; name: string; message: string; created_at: string }[];
  /** Sinema Kita: foto latar berurutan dan video prewedding. */
  gallery?: { url: string; focusX: number; focusY: number }[];
  video?: InvitationVideo;
};

export function names(d: InvitationData): [string, string] {
  if (d.brideName || d.groomName) return [d.brideName || "…", d.groomName || "…"];
  const [a, b] = d.coupleLabel.split(/\s*&\s*/);
  return [a ?? d.coupleLabel, b ?? ""];
}

function CoupleNames({ d, size = "lg" }: { d: InvitationData; size?: "lg" | "xl" }) {
  const [a, b] = names(d);
  const cls =
    size === "xl"
      ? "text-[2.6rem] leading-[1.05] sm:text-6xl lg:text-7xl"
      : "text-[2.3rem] leading-[1.05] sm:text-5xl lg:text-[3.6rem]";
  return (
    <h1 className={`design-names font-serif font-medium italic text-olive-800 break-words hyphens-auto ${cls}`}>
      <span className="block">{a}</span>
      {b && <span className="my-1 block font-serif text-[0.55em] not-italic text-gold-500">&amp;</span>}
      {b && <span className="block">{b}</span>}
    </h1>
  );
}

export function InfoBlock({ d, mode, token, centered = true }: { d: InvitationData; mode: "live" | "preview"; token?: string; centered?: boolean }) {
  const t = guestT(d.locale);
  const align = centered ? "text-center items-center" : "text-center items-center lg:text-left lg:items-start";
  return (
    <div className={`flex flex-col gap-5 ${align}`}>
      <section aria-label={t.recipient} className="w-full rounded-xl border border-gold-300/70 bg-ivory-50/70 px-4 py-4">
        <p className="text-xs uppercase tracking-[0.2em] text-stone-500">{t.dear}</p>
        <p className="mt-1 font-serif text-2xl font-semibold text-ink break-words hyphens-auto sm:text-[1.7rem]">{d.salutation}</p>
        <p className="mt-1 text-sm font-medium text-olive-600">{paxLabel(d.pax, d.locale)}</p>
      </section>

      <section aria-label={t.whenAria} className="w-full">
        <p className="text-xs uppercase tracking-[0.2em] text-stone-500">{d.extras.akad.enabled ? GUEST_EXTRA[d.locale].reception + " · " + t.when : t.when}</p>
        {d.eventDate ? (
          <>
            <p className="mt-1 font-serif text-2xl font-semibold text-ink">{formatTanggal(d.eventDate, true, d.locale)}</p>
            <p className="text-base text-stone-700">
              {t.at(formatJam(d.eventTime, d.locale), tzAbbr(d.timezone))}
            </p>
          </>
        ) : (
          <p className="mt-1 text-stone-500">{t.tba}</p>
        )}
      </section>

      <section aria-label={t.whereAria} className="w-full">
        <p className="text-xs uppercase tracking-[0.2em] text-stone-500">{t.where}</p>
        <p className="mt-1 font-serif text-2xl font-semibold text-ink break-words">{d.venueName || t.venueTba}</p>
        {d.address && <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-stone-700 break-words">{d.address}</p>}
        {d.routeUrl && (
          <a
            href={d.routeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-full border border-gold-500 px-5 py-2 text-sm font-semibold text-gold-700 hover:bg-gold-300/20"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" />
              <circle cx="12" cy="9.5" r="2.5" />
            </svg>
            {t.route}
          </a>
        )}
      </section>

      <div className="w-full">
        <div className="gold-rule mb-4" />
        <p className="mb-3 text-sm text-stone-600">{t.confirm}</p>
        <RsvpButtons mode={mode} token={token} initial={d.rsvp} locale={d.locale} />
      </div>
    </div>
  );
}

function Header({ d }: { d: InvitationData }) {
  return (
    <>
      <p className="text-xs font-semibold uppercase tracking-[0.35em] text-gold-600">{guestT(d.locale).kicker}</p>
      <div className="mt-4">
        <CoupleNames d={d} />
      </div>
      {d.greeting && <p className="mx-auto mt-4 max-w-md whitespace-pre-line font-serif text-lg italic leading-relaxed text-stone-700">{d.greeting}</p>}
      <GoldDivider className="my-6" />
    </>
  );
}

function Photo({ d, variant }: { d: InvitationData; variant: "arch" | "banner" }) {
  const pos = `${d.focusX}% ${d.focusY}%`;
  if (variant === "banner") {
    return (
      <div className="banner-frame relative">
        <div className="arch-inner aspect-[16/8]">
          <img src={d.photoUrl!} alt={guestT(d.locale).photoAlt(d.coupleLabel)} className="h-full w-full object-cover" style={{ objectPosition: pos }} />
        </div>
        <FloralCluster className="pointer-events-none absolute -bottom-6 -left-6 w-36" />
        <FloralCluster flip className="pointer-events-none absolute -bottom-6 -right-6 w-36" />
      </div>
    );
  }
  return (
    <div className="relative mx-auto w-full max-w-[22rem] lg:max-w-none">
      <div className="arch-frame">
        <div className="arch-inner aspect-[4/5] lg:aspect-[3/4]">
          <img src={d.photoUrl!} alt={guestT(d.locale).photoAlt(d.coupleLabel)} className="h-full w-full object-cover" style={{ objectPosition: pos }} />
        </div>
      </div>
      <FloralCluster className="pointer-events-none absolute -bottom-5 -left-7 w-32 sm:w-40 lg:-left-12 lg:w-56" />
      <FloralCluster flip className="pointer-events-none absolute -bottom-5 -right-7 w-28 sm:w-36 lg:-right-12 lg:w-48" />
    </div>
  );
}

function PaperShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="paper relative min-h-screen overflow-hidden">
      <BatikCorner className="pointer-events-none absolute left-0 top-0 w-20 sm:w-28 lg:w-36" />
      <BatikCorner className="pointer-events-none absolute right-0 top-0 w-20 -scale-x-100 sm:w-28 lg:w-36" />
      <BatikCorner className="pointer-events-none absolute bottom-0 left-0 w-20 -scale-y-100 sm:w-28 lg:w-36" />
      <BatikCorner className="pointer-events-none absolute bottom-0 right-0 w-20 -scale-100 sm:w-28 lg:w-36" />
      <div className="pointer-events-none absolute inset-3 rounded-[18px] border border-gold-400/60 sm:inset-5" />
      <div className="pointer-events-none absolute inset-[18px] rounded-[14px] border border-gold-300/40 sm:inset-[26px]" />
      <div className="relative">{children}</div>
    </div>
  );
}

function PotretLayout({ d, mode, token }: { d: InvitationData; mode: "live" | "preview"; token?: string }) {
  return (
    <PaperShell>
      <div className="design-hero mx-auto max-w-6xl px-6 py-10 sm:px-10 sm:py-14 lg:grid lg:min-h-screen lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:items-center lg:gap-16 lg:px-16">
        {/* HP */}
        <div className="fade-up mb-10 md:hidden">
          <Photo d={d} variant="arch" />
        </div>
        {/* Tablet */}
        <div className="fade-up mb-12 hidden md:block lg:hidden">
          <Photo d={d} variant="banner" />
        </div>
        {/* Laptop */}
        <div className="fade-up hidden lg:block">
          <Photo d={d} variant="arch" />
        </div>
        <div className="fade-up text-center [animation-delay:150ms] md:mx-auto md:max-w-xl lg:max-w-none">
          <Header d={d} />
          <InfoBlock d={d} mode={mode} token={token} />
        </div>
      </div>
    </PaperShell>
  );
}

function Monogram({ d }: { d: InvitationData }) {
  const [a, b] = names(d);
  const ia = a.trim().charAt(0).toUpperCase();
  const ib = b.trim().charAt(0).toUpperCase();
  return (
    <div className="relative mx-auto w-full max-w-[24rem]">
      <div className="arch-frame">
        <div className="arch-inner paper relative flex aspect-[3/4] flex-col items-center justify-center">
          <BatikCorner className="pointer-events-none absolute bottom-0 left-0 w-24 -scale-y-100 opacity-80" />
          <BatikCorner className="pointer-events-none absolute bottom-0 right-0 w-24 -scale-100 opacity-80" />
          <div className="pointer-events-none absolute inset-4 rounded-t-full border border-gold-300/80" />
          <p className="relative font-serif text-[6.5rem] font-light italic leading-none text-olive-700">
            {ia}
            {ib && <span className="mx-1 align-middle text-5xl not-italic text-gold-500">&amp;</span>}
            {ib}
          </p>
          <GoldDivider className="relative my-5" />
          <p className="relative text-xs uppercase tracking-[0.35em] text-gold-600">{d.eventDate ? formatTanggal(d.eventDate, false, d.locale) : guestT(d.locale).saveDate}</p>
        </div>
      </div>
      <FloralCluster className="pointer-events-none absolute -left-14 -top-4 w-64 -scale-y-100" />
      <FloralCluster className="pointer-events-none absolute -bottom-8 -left-14 w-64" />
      <FloralCluster flip className="pointer-events-none absolute -bottom-8 -right-14 w-72" />
    </div>
  );
}

function KlasikLayout({ d, mode, token }: { d: InvitationData; mode: "live" | "preview"; token?: string }) {
  return (
    <PaperShell>
      <div className="design-hero mx-auto max-w-6xl px-6 py-12 sm:px-12 sm:py-16 lg:grid lg:min-h-screen lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:items-center lg:gap-16 lg:px-16">
        <div className="fade-up hidden lg:block">
          <Monogram d={d} />
        </div>
        <div className="fade-up relative text-center [animation-delay:150ms] md:mx-auto md:max-w-xl lg:max-w-none">
          <div className="relative mb-2 flex justify-center lg:hidden" aria-hidden>
            <FloralCluster className="w-40 -scale-y-100 sm:w-52" />
            <FloralCluster flip className="w-40 -scale-y-100 sm:w-52" />
          </div>
          <p className="text-xs font-semibold uppercase tracking-[0.35em] text-gold-600">{guestT(d.locale).kicker}</p>
          <div className="mt-5">
            <CoupleNames d={d} size="xl" />
          </div>
          {d.greeting && <p className="mx-auto mt-5 max-w-md whitespace-pre-line font-serif text-lg italic leading-relaxed text-stone-700">{d.greeting}</p>}
          <GoldDivider className="my-7" />
          <InfoBlock d={d} mode={mode} token={token} />
          <div className="mt-8 flex justify-center lg:hidden" aria-hidden>
            <FloralCluster className="w-40 sm:w-52" />
            <FloralCluster flip className="w-40 sm:w-52" />
          </div>
        </div>
      </div>
    </PaperShell>
  );
}

export default function InvitationView({ data, mode, token }: { data: InvitationData; mode: "live" | "preview"; token?: string }) {
  if (data.theme === "sakura-fuji") return <SakuraInvitation data={data} mode={mode} token={token} />;
  if (data.theme === "taman-kertas") return <TamanKertasInvitation data={data} mode={mode} token={token} />;
  if (data.theme === "malam-lentera") return <MalamLenteraInvitation data={data} mode={mode} token={token} />;
  if (data.theme === "gapura-bali") return <GapuraBaliInvitation data={data} mode={mode} token={token} />;
  if (data.theme === "wayang-kulit") return <WayangKulitInvitation data={data} mode={mode} token={token} />;
  if (data.theme === "panggung-cat-air") return <PanggungInvitation data={data} mode={mode} token={token} />;
  if (data.theme === "bilik-foto") return <BilikFotoInvitation data={data} mode={mode} token={token} />;
  if (data.theme === "kamera-instan") return <BilikFotoInvitation data={data} mode={mode} token={token} variant="instant" />;
  if (data.theme === "tuas-cinta") return <BilikFotoInvitation data={data} mode={mode} token={token} variant="slot" />;
  if (data.theme === "cahaya-akad") return <CahayaAkadInvitation data={data} mode={mode} token={token} />;
  if (data.theme === "sinema-kita") return <SinemaKitaInvitation data={data} mode={mode} token={token} />;
  if (data.theme === "kabut-pagi") return <KabutPagiInvitation data={data} mode={mode} token={token} />;
  if (isSuratTheme(data.theme)) return <SepucukSuratInvitation data={data} mode={mode} token={token} />;
  if (data.theme === "jalan-berdua") return <JalanBerduaInvitation data={data} mode={mode} token={token} />;
  if (data.theme === "minangkabau") return <MinangInvitation data={data} mode={mode} token={token} />;
  if (data.theme === "burgundy") return <BurgundyInvitation data={data} mode={mode} token={token} continueId={token ?? "pratinjau"} />;
  if (data.theme === "tirai-beludru") return <VelvetInvitation data={data} mode={mode} token={token} />;
  if (data.theme === "taman-pegunungan") return <MountainInvitation data={data} mode={mode} token={token} />;
  const usePhoto = data.packageCode === "potret" && !!data.photoUrl;
  const x = GUEST_EXTRA[data.locale];
  return (
    <div lang={data.locale} className={data.style ? "studio-design" : undefined} style={data.style ? styleVariables(data.style) : undefined}
      data-layout={data.style?.layout} data-font={data.style?.font} data-motion={data.style?.motion}>
      {usePhoto ? <PotretLayout d={data} mode={mode} token={token} /> : <KlasikLayout d={data} mode={mode} token={token} />}
      <MoreSections d={data} mode={mode} token={token} />
      {data.musicUrl && <MusicPlayer src={data.musicUrl} labelOn={x.musicOn} labelOff={x.musicOff} />}
    </div>
  );
}

// ---------- Bagian tambahan di bawah sampul ----------
function Section({ title, children, label }: { title: string; children: React.ReactNode; label?: string }) {
  return (
    <section aria-label={label ?? title} className="fade-up mx-auto w-full max-w-2xl px-6 py-12 text-center sm:px-10">
      <h2 className="font-serif text-3xl font-medium italic text-olive-800 sm:text-4xl">{title}</h2>
      <GoldDivider className="my-5" />
      {children}
    </section>
  );
}

export function MoreSections({ d, mode, token, showProfile = true, skipCountdown = false, skipAkad = false }: { d: InvitationData; mode: "live" | "preview"; token?: string; showProfile?: boolean; skipCountdown?: boolean; skipAkad?: boolean }) {
  const x = GUEST_EXTRA[d.locale];
  const e = d.extras;
  const hasProfile = !!(e.brideFull || e.groomFull || e.brideParents || e.groomParents || e.opening);
  const [a, b] = names(d);
  return (
    <div className="paper relative overflow-hidden pb-24">
      <div className="pointer-events-none absolute inset-3 rounded-[18px] border border-gold-400/40 sm:inset-5" />
      <div className="relative">
        {showProfile && hasProfile && (
          <Section title={x.couple}>
            {e.opening && <p className="font-serif text-xl italic text-gold-700">{e.opening}</p>}
            <div className="mt-6 grid gap-8 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
              <div>
                <p className="font-serif text-3xl font-semibold text-ink break-words">{e.brideFull || a}</p>
                {e.brideParents && <p className="mt-2 text-sm leading-relaxed text-stone-600">{e.brideParents}</p>}
              </div>
              <p className="font-serif text-4xl text-gold-500" aria-hidden>&amp;</p>
              <div>
                <p className="font-serif text-3xl font-semibold text-ink break-words">{e.groomFull || b}</p>
                {e.groomParents && <p className="mt-2 text-sm leading-relaxed text-stone-600">{e.groomParents}</p>}
              </div>
            </div>
          </Section>
        )}

        {d.countdown && !skipCountdown && (
          <Section title={x.countdown}>
            <Countdown target={d.countdown} offsetMin={d.tzOffsetMin} units={x.units} started={x.started} />
            {d.calendarUrl && (
              <a href={d.calendarUrl} target="_blank" rel="noopener noreferrer"
                className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-full border border-gold-500 px-5 py-2 text-sm font-semibold text-gold-700 hover:bg-gold-300/20">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></svg>
                {x.saveDate}
              </a>
            )}
          </Section>
        )}

        {e.akad.enabled && !skipAkad && (
          <Section title={x.akad}>
            {e.akad.date && <p className="font-serif text-2xl font-semibold text-ink">{formatTanggal(e.akad.date, true, d.locale)}</p>}
            {e.akad.time && <p className="text-base text-stone-700">{guestT(d.locale).at(formatJam(e.akad.time, d.locale), tzAbbr(d.timezone))}</p>}
            {e.akad.venue && <p className="mt-4 font-serif text-2xl font-semibold text-ink break-words">{e.akad.venue}</p>}
            {e.akad.address && <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-stone-700 break-words">{e.akad.address}</p>}
            {d.akadRouteUrl && (
              <a href={d.akadRouteUrl} target="_blank" rel="noopener noreferrer"
                className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-full border border-gold-500 px-5 py-2 text-sm font-semibold text-gold-700 hover:bg-gold-300/20">
                {x.route}
              </a>
            )}
          </Section>
        )}

        {e.livestreamUrl && (
          <Section title={x.live}>
            <p className="text-stone-700">{x.liveBody}</p>
            <a href={e.livestreamUrl} target="_blank" rel="noopener noreferrer"
              className="mt-5 inline-flex min-h-12 items-center rounded-full bg-olive-600 px-6 text-sm font-semibold text-white hover:bg-olive-700">
              {x.liveCta} ↗
            </a>
          </Section>
        )}

        {e.story.length > 0 && (
          <Section title={x.story}>
            <ol className="relative mx-auto max-w-lg space-y-8 border-l border-gold-400/70 pl-6 text-left">
              {e.story.map((s, i) => (
                <li key={i} className="relative">
                  <span className="absolute -left-[31px] top-1.5 h-3 w-3 rounded-full border-2 border-gold-500 bg-ivory-50" aria-hidden />
                  <p className="font-serif text-xl font-semibold text-olive-800">{s.title}</p>
                  {s.date && <p className="text-xs uppercase tracking-widest text-gold-600">{s.date}</p>}
                  {s.text && <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-stone-700">{s.text}</p>}
                </li>
              ))}
            </ol>
          </Section>
        )}

        {e.gifts.length > 0 && (
          <Section title={x.gift}>
            <p className="text-stone-700">{x.giftBody}</p>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {e.gifts.map((g, i) => (
                <div key={i} className="rounded-2xl border border-gold-300 bg-ivory-50/80 px-5 py-5">
                  <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold-600">{g.bank}</p>
                  <p className="mt-2 font-mono text-xl font-semibold tracking-wider text-ink break-all">{g.number}</p>
                  {g.holder && <p className="mt-1 text-sm text-stone-600">{x.holder} {g.holder}</p>}
                  <CopyButton text={g.number} label={x.copy} done={x.copied} />
                </div>
              ))}
            </div>
          </Section>
        )}

        {e.wishesEnabled && (
          <Section title={x.wishes}>
            <Wishes mode={mode} token={token} from={d.salutation} initial={d.wishes} locale={d.locale} />
          </Section>
        )}

        <Section title={x.thanks}>
          <p className="mx-auto max-w-md leading-relaxed text-stone-700">{x.thanksBody}</p>
          <p className="mt-6 font-serif text-3xl italic text-olive-800">{a}{b ? ` & ${b}` : ""}</p>
        </Section>
      </div>
    </div>
  );
}
