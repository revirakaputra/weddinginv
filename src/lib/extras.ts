// Konten tambahan acara (disimpan sebagai JSON di events.extras). Aman dipakai di server maupun browser.

export type Akad = { enabled: boolean; date: string; time: string; venue: string; address: string; mapsUrl: string };
export type StoryItem = { title: string; date: string; text: string };
export type GiftAccount = { bank: string; number: string; holder: string };

export type Extras = {
  opening: string; // salam pembuka, mis. "Assalamu'alaikum Wr. Wb."
  brideFull: string;
  groomFull: string;
  brideParents: string; // "Putri dari Bapak … & Ibu …"
  groomParents: string;
  akad: Akad;
  livestreamUrl: string;
  story: StoryItem[];
  gifts: GiftAccount[];
  wishesEnabled: boolean;
};

export const MAX_STORY = 6;
export const MAX_GIFTS = 4;

export const EMPTY_EXTRAS: Extras = {
  opening: "",
  brideFull: "",
  groomFull: "",
  brideParents: "",
  groomParents: "",
  akad: { enabled: false, date: "", time: "", venue: "", address: "", mapsUrl: "" },
  livestreamUrl: "",
  story: [],
  gifts: [],
  wishesEnabled: true,
};

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const ymd = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : "");
const hm = (v: unknown) => (typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : "");

/** Membaca JSON dari database atau formulir; nilai yang tidak dikenal diabaikan, panjang dibatasi. */
export function parseExtras(raw: unknown): Extras {
  let o: Record<string, unknown> = {};
  if (typeof raw === "string") {
    try {
      o = JSON.parse(raw) ?? {};
    } catch {
      o = {};
    }
  } else if (raw && typeof raw === "object") o = raw as Record<string, unknown>;
  const a = (o.akad ?? {}) as Record<string, unknown>;
  const arr = (v: unknown) => (Array.isArray(v) ? v : []);
  return {
    opening: str(o.opening, 300),
    brideFull: str(o.brideFull, 120),
    groomFull: str(o.groomFull, 120),
    brideParents: str(o.brideParents, 200),
    groomParents: str(o.groomParents, 200),
    akad: {
      enabled: a.enabled === true,
      date: ymd(a.date),
      time: hm(a.time),
      venue: str(a.venue, 150),
      address: str(a.address, 500),
      mapsUrl: str(a.mapsUrl, 500),
    },
    livestreamUrl: str(o.livestreamUrl, 500),
    story: arr(o.story)
      .slice(0, MAX_STORY)
      .map((s: Record<string, unknown>) => ({ title: str(s?.title, 80), date: str(s?.date, 40), text: str(s?.text, 600) }))
      .filter((s) => s.title || s.text),
    gifts: arr(o.gifts)
      .slice(0, MAX_GIFTS)
      .map((g: Record<string, unknown>) => ({ bank: str(g?.bank, 40), number: str(g?.number, 40).replace(/[^\d\s.-]/g, ""), holder: str(g?.holder, 80) }))
      .filter((g) => g.bank && g.number),
    wishesEnabled: o.wishesEnabled !== false,
  };
}

/** Hanya link https YouTube / Instagram / Zoom / Google Meet / TikTok / Facebook yang diterima untuk live streaming. */
const LIVE_HOSTS = /(^|\.)(youtube\.com|youtu\.be|instagram\.com|zoom\.us|meet\.google\.com|tiktok\.com|facebook\.com|fb\.watch)$/i;
export function validLivestream(u: string) {
  if (!u) return true;
  try {
    const x = new URL(u);
    return x.protocol === "https:" && LIVE_HOSTS.test(x.hostname);
  } catch {
    return false;
  }
}

/** Waktu mulai paling awal (akad bila ada) sebagai target hitung mundur. */
export function countdownTarget(eventDate: string | null, eventTime: string | null, extras: Extras) {
  const opts = [[eventDate, eventTime] as const];
  if (extras.akad.enabled && extras.akad.date) opts.push([extras.akad.date, extras.akad.time] as const);
  const valid = opts.filter((o): o is readonly [string, string | null] => !!o[0]).map(([d, t]) => `${d}T${t || "00:00"}`);
  return valid.sort()[0] ?? null;
}
