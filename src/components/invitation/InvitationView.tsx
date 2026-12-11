// Komponen undangan yang SAMA dipakai halaman tamu dan pratinjau dashboard.
import { formatJam, formatTanggal, paxLabel, tzAbbr, type Locale } from "@/lib/format";
import { guestT } from "@/lib/i18n/guest";
import { BatikCorner, FloralCluster, GoldDivider } from "@/components/ornaments";
import RsvpButtons from "./RsvpButtons";

export type InvitationData = {
  packageCode: "klasik" | "potret";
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
  focusX: number;
  focusY: number;
  salutation: string;
  pax: number;
  rsvp: "belum" | "hadir" | "tidak";
  locale: Locale;
};

function names(d: InvitationData): [string, string] {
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
    <h1 className={`font-serif font-medium italic text-olive-800 break-words hyphens-auto ${cls}`}>
      <span className="block">{a}</span>
      {b && <span className="my-1 block font-serif text-[0.55em] not-italic text-gold-500">&amp;</span>}
      {b && <span className="block">{b}</span>}
    </h1>
  );
}

function InfoBlock({ d, mode, token, centered = true }: { d: InvitationData; mode: "live" | "preview"; token?: string; centered?: boolean }) {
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
        <p className="text-xs uppercase tracking-[0.2em] text-stone-500">{t.when}</p>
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
      <div className="mx-auto max-w-6xl px-6 py-10 sm:px-10 sm:py-14 lg:grid lg:min-h-screen lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:items-center lg:gap-16 lg:px-16">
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
      <div className="mx-auto max-w-6xl px-6 py-12 sm:px-12 sm:py-16 lg:grid lg:min-h-screen lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:items-center lg:gap-16 lg:px-16">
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
  const usePhoto = data.packageCode === "potret" && !!data.photoUrl;
  return (
    <div lang={data.locale}>
      {usePhoto ? <PotretLayout d={data} mode={mode} token={token} /> : <KlasikLayout d={data} mode={mode} token={token} />}
    </div>
  );
}
