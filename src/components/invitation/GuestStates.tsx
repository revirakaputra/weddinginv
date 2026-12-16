import { BatikCorner, FloralCluster, GoldDivider, LockIcon } from "@/components/ornaments";
import { openInvitationAction, requestHelpAction } from "@/app/u/actions";
import { paxLabel, type Locale } from "@/lib/format";
import { guestT } from "@/lib/i18n/guest";
import SubmitButton from "@/components/SubmitButton";
import { styleVariables, type DesignStyle } from "@/lib/designStyle";

function Shell({ children, locale, style }: { children: React.ReactNode; locale?: Locale; style?: DesignStyle | null }) {
  return (
    <main lang={locale} className={`paper relative flex min-h-screen items-center justify-center overflow-hidden px-5 py-14 ${style ? "studio-design" : ""}`}
      style={style ? styleVariables(style) : undefined} data-layout={style?.layout} data-font={style?.font} data-motion={style?.motion}>
      <BatikCorner className="pointer-events-none absolute left-0 top-0 w-20 sm:w-32" />
      <BatikCorner className="pointer-events-none absolute bottom-0 right-0 w-20 -scale-100 sm:w-32" />
      <div className="pointer-events-none absolute inset-3 rounded-[18px] border border-gold-400/60 sm:inset-5" />
      <div className="relative w-full max-w-lg text-center">{children}</div>
    </main>
  );
}

export function CoverPage({ token, couple, salutation, pax, locale, style }: { token: string; couple: string; salutation: string; pax: number; locale: Locale; style?: DesignStyle | null }) {
  const [a, b] = couple.split(/\s*&\s*/);
  const t = guestT(locale);
  return (
    <Shell locale={locale} style={style}>
      <div className="mb-2 flex justify-center" aria-hidden>
        <FloralCluster className="w-36 -scale-y-100 sm:w-44" />
        <FloralCluster flip className="w-36 -scale-y-100 sm:w-44" />
      </div>
      <p className="text-xs font-semibold uppercase tracking-[0.35em] text-gold-600">{t.kicker}</p>
      <h1 className="design-names fade-up mt-4 font-serif text-[2.6rem] font-medium italic leading-[1.1] text-olive-800 break-words hyphens-auto sm:text-6xl">
        <span className="block">{a}</span>
        {b && <span className="my-1 block text-3xl not-italic text-gold-500">&amp;</span>}
        {b && <span className="block">{b}</span>}
      </h1>
      <GoldDivider className="my-7" />
      <p className="text-xs uppercase tracking-[0.2em] text-stone-500">{t.dear}</p>
      <p className="mt-2 font-serif text-3xl font-semibold text-ink break-words">{salutation}</p>
      <p className="mt-1 text-sm font-medium text-olive-600">{paxLabel(pax, locale)}</p>
      <form action={openInvitationAction} className="mt-8">
        <input type="hidden" name="token" value={token} />
        <SubmitButton className="min-h-12 w-full rounded-full bg-olive-600 px-8 py-3 text-base font-semibold text-white shadow hover:bg-olive-700 sm:w-auto" pendingText={t.opening}>
          {t.open}
        </SubmitButton>
      </form>
      <p className="mx-auto mt-5 max-w-sm text-xs leading-relaxed text-stone-600">
        {t.coverNote}
      </p>
    </Shell>
  );
}

export function LockedPage({ token, hasHelp, requested, locale }: { token: string; hasHelp: boolean; requested: boolean; locale: Locale }) {
  const t = guestT(locale);
  return (
    <Shell locale={locale}>
      <div className="flex justify-center">
        <LockIcon size={112} />
      </div>
      <h1 className="mt-6 font-serif text-3xl font-semibold text-ink">{t.lockedTitle}</h1>
      <p className="mx-auto mt-3 max-w-md text-base leading-relaxed text-stone-700">
        {t.lockedBody}
      </p>
      {requested ? (
        <p role="status" className="mx-auto mt-6 max-w-sm rounded-lg bg-olive-50 px-4 py-3 text-sm text-olive-700">
          {t.helpRequested}
        </p>
      ) : (
        <form action={requestHelpAction} className="mt-7">
          <input type="hidden" name="token" value={token} />
          <SubmitButton className="min-h-12 rounded-full border border-gold-500 bg-ivory-50 px-6 py-3 text-sm font-semibold text-gold-700 hover:bg-ivory-100" pendingText={t.processing}>
            {hasHelp ? t.contact : t.askReset}
          </SubmitButton>
        </form>
      )}
    </Shell>
  );
}

export function InvalidPage() {
  return (
    <Shell>
      <p className="font-serif text-6xl text-gold-500" aria-hidden>
        ✕
      </p>
      <h1 className="mt-4 font-serif text-3xl font-semibold text-ink">Link undangan tidak berlaku</h1>
      <p className="mt-3 text-stone-700">Link ini salah ketik atau sudah diganti oleh pengirim. Mintalah link terbaru kepada pengirim undangan.</p>
      <GoldDivider className="my-6" />
      <h2 lang="en" className="font-serif text-2xl font-semibold text-ink">This invitation link is not valid</h2>
      <p lang="en" className="mt-2 text-stone-700">The link was mistyped or has been replaced by the sender. Please ask the sender for the latest link.</p>
    </Shell>
  );
}

export function ExpiredPage({ couple, locale }: { couple: string; locale: Locale }) {
  const t = guestT(locale);
  return (
    <Shell locale={locale}>
      <GoldDivider />
      <h1 className="mt-6 font-serif text-3xl font-semibold text-ink">{t.expiredTitle}</h1>
      <p className="mt-3 text-stone-700">
        {t.expiredBody(couple)}
      </p>
    </Shell>
  );
}
