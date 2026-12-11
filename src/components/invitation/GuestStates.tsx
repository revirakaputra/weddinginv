import { BatikCorner, FloralCluster, GoldDivider, LockIcon } from "@/components/ornaments";
import { openInvitationAction, requestHelpAction } from "@/app/u/actions";
import { paxLabel } from "@/lib/format";
import SubmitButton from "@/components/SubmitButton";

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="paper relative flex min-h-screen items-center justify-center overflow-hidden px-5 py-14">
      <BatikCorner className="pointer-events-none absolute left-0 top-0 w-20 sm:w-32" />
      <BatikCorner className="pointer-events-none absolute bottom-0 right-0 w-20 -scale-100 sm:w-32" />
      <div className="pointer-events-none absolute inset-3 rounded-[18px] border border-gold-400/60 sm:inset-5" />
      <div className="relative w-full max-w-lg text-center">{children}</div>
    </main>
  );
}

export function CoverPage({ token, couple, salutation, pax }: { token: string; couple: string; salutation: string; pax: number }) {
  const [a, b] = couple.split(/\s*&\s*/);
  return (
    <Shell>
      <div className="mb-2 flex justify-center" aria-hidden>
        <FloralCluster className="w-36 -scale-y-100 sm:w-44" />
        <FloralCluster flip className="w-36 -scale-y-100 sm:w-44" />
      </div>
      <p className="text-xs font-semibold uppercase tracking-[0.35em] text-gold-600">Undangan Pernikahan</p>
      <h1 className="mt-4 font-serif text-[2.6rem] font-medium italic leading-[1.1] text-olive-800 break-words hyphens-auto sm:text-6xl">
        <span className="block">{a}</span>
        {b && <span className="my-1 block text-3xl not-italic text-gold-500">&amp;</span>}
        {b && <span className="block">{b}</span>}
      </h1>
      <GoldDivider className="my-7" />
      <p className="text-xs uppercase tracking-[0.2em] text-stone-500">Kepada Yth.</p>
      <p className="mt-2 font-serif text-3xl font-semibold text-ink break-words">{salutation}</p>
      <p className="mt-1 text-sm font-medium text-olive-600">{paxLabel(pax)}</p>
      <form action={openInvitationAction} className="mt-8">
        <input type="hidden" name="token" value={token} />
        <SubmitButton className="min-h-12 w-full rounded-full bg-olive-600 px-8 py-3 text-base font-semibold text-white shadow hover:bg-olive-700 sm:w-auto" pendingText="Membuka…">
          Buka Undangan
        </SubmitButton>
      </form>
      <p className="mx-auto mt-5 max-w-sm text-xs leading-relaxed text-stone-600">
        Undangan ini bersifat pribadi dan akan tersimpan di browser yang Anda pakai saat menekan tombol di atas. Jika ingin membukanya lagi nanti, gunakan browser yang sama (misalnya Chrome atau Safari).
      </p>
    </Shell>
  );
}

export function LockedPage({ token, hasHelp, requested }: { token: string; hasHelp: boolean; requested: boolean }) {
  return (
    <Shell>
      <div className="flex justify-center">
        <LockIcon size={112} />
      </div>
      <h1 className="mt-6 font-serif text-3xl font-semibold text-ink">Undangan ini bersifat pribadi.</h1>
      <p className="mx-auto mt-3 max-w-md text-base leading-relaxed text-stone-700">
        Silakan buka melalui browser yang pertama kali digunakan atau hubungi pengirim untuk meminta reset akses.
      </p>
      {requested ? (
        <p role="status" className="mx-auto mt-6 max-w-sm rounded-lg bg-olive-50 px-4 py-3 text-sm text-olive-700">
          Permintaan reset sudah dicatat. Pengirim akan memutuskan apakah akses direset.
        </p>
      ) : (
        <form action={requestHelpAction} className="mt-7">
          <input type="hidden" name="token" value={token} />
          <SubmitButton className="min-h-12 rounded-full border border-gold-500 bg-ivory-50 px-6 py-3 text-sm font-semibold text-gold-700 hover:bg-ivory-100" pendingText="Memproses…">
            {hasHelp ? "Hubungi pengirim" : "Minta reset akses"}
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
    </Shell>
  );
}

export function ExpiredPage({ couple }: { couple: string }) {
  return (
    <Shell>
      <GoldDivider />
      <h1 className="mt-6 font-serif text-3xl font-semibold text-ink">Masa aktif undangan telah berakhir</h1>
      <p className="mt-3 text-stone-700">
        Undangan pernikahan {couple} sudah tidak dapat dibuka dan konfirmasi kehadiran tidak lagi diterima. Terima kasih atas perhatian Anda.
      </p>
    </Shell>
  );
}
