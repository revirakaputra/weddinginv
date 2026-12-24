import type { InvitationData } from "@/components/invitation/InvitationView";
import { portraitUrls } from "./photos";
import type { Db } from "./db";
import { getPackage, guestSalutation, listWishes, type EventRow, type InvitationRow } from "./services";
import { routeUrl } from "./maps";
import { countdownTarget, parseExtras } from "./extras";
import { musicUrl } from "./music";
import { GUEST_EXTRA } from "./i18n/guestExtra";
import { parseDesignStyle } from "./designStyle";
import { isGalleryTheme, galleryPhotos, invitationVideo } from "./gallery";

export function photoUrl(event: EventRow) {
  return event.photo_path ? `/api/foto/${event.id}?v=${event.photo_version}` : null;
}

export async function toInvitationData(
  db: Db,
  event: EventRow,
  recipient: Pick<InvitationRow, "recipient_name" | "pax" | "custom_salutation" | "rsvp">,
): Promise<InvitationData> {
  const pkg = await getPackage(db, event.package_code);
  const extras = parseExtras(event.extras);
  const target = countdownTarget(event.event_date, event.event_time, extras);
  return {
    packageCode: pkg?.allows_photo ? "potret" : "klasik",
    theme: event.theme ?? "klasik",
    style: parseDesignStyle(event.design_style),
    brideName: event.bride_name,
    groomName: event.groom_name,
    coupleLabel: event.couple_label,
    greeting: event.greeting,
    eventDate: event.event_date,
    eventTime: event.event_time,
    timezone: event.timezone,
    venueName: event.venue_name,
    address: event.address,
    routeUrl: routeUrl(event),
    photoUrl: pkg?.allows_photo ? photoUrl(event) : null,
    portraits: pkg?.allows_photo && event.theme === "minangkabau" ? await portraitUrls(db, event.id) : undefined,
    focusX: event.photo_focus_x,
    focusY: event.photo_focus_y,
    salutation: guestSalutation(recipient, event.invitation_locale),
    pax: recipient.pax,
    rsvp: recipient.rsvp,
    locale: event.invitation_locale,
    extras,
    akadRouteUrl: extras.akad.enabled ? routeUrl({ lat: null, lng: null, maps_url: extras.akad.mapsUrl, venue_name: extras.akad.venue, address: extras.akad.address }) : null,
    countdown: target,
    tzOffsetMin: TZ_OFFSET[event.timezone] ?? 420,
    calendarUrl: target ? calendarUrl(event, target, GUEST_EXTRA[event.invitation_locale].calendarTitle(event.couple_label)) : null,
    musicUrl: musicUrl(event),
    ...(isGalleryTheme(event.theme) && pkg?.allows_photo ? { gallery: await galleryPhotos(db, event.id), video: invitationVideo(event) } : {}),
    wishes: extras.wishesEnabled ? (await listWishes(db, event.id)).map(({ id, name, message, created_at }) => ({ id, name, message, created_at })) : [],
  };
}

/** Penerima contoh untuk pratinjau bila belum ada tamu. */
export const SAMPLE_RECIPIENT = { recipient_name: "Amar Maulana", pax: 2, custom_salutation: "", rsvp: "belum" as const };

const TZ_OFFSET: Record<string, number> = { "Asia/Jakarta": 420, "Asia/Makassar": 480, "Asia/Jayapura": 540 };

/** Link Google Calendar (tanpa login, tanpa data tamu). Durasi default 3 jam. */
function calendarUrl(event: EventRow, target: string, title: string) {
  const start = target.replace(/[-:]/g, "") + "00";
  const d = new Date(Date.parse(target + ":00Z") + 3 * 3600000).toISOString().slice(0, 19).replace(/[-:]/g, "");
  const q = new URLSearchParams({
    action: "TEMPLATE",
    text: title,
    dates: `${start}/${d}`,
    ctz: event.timezone,
    location: [event.venue_name, event.address].filter(Boolean).join(", "),
  });
  return `https://calendar.google.com/calendar/render?${q}`;
}
