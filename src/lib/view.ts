import type { InvitationData } from "@/components/invitation/InvitationView";
import type { Db } from "./db";
import { getPackage, guestSalutation, type EventRow, type InvitationRow } from "./services";
import { routeUrl } from "./maps";

export function photoUrl(event: EventRow) {
  return event.photo_path ? `/api/foto/${event.id}?v=${event.photo_version}` : null;
}

export async function toInvitationData(
  db: Db,
  event: EventRow,
  recipient: Pick<InvitationRow, "recipient_name" | "pax" | "custom_salutation" | "rsvp">,
): Promise<InvitationData> {
  const pkg = await getPackage(db, event.package_code);
  return {
    packageCode: pkg?.allows_photo ? "potret" : "klasik",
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
    focusX: event.photo_focus_x,
    focusY: event.photo_focus_y,
    salutation: guestSalutation(recipient, event.invitation_locale),
    pax: recipient.pax,
    rsvp: recipient.rsvp,
    locale: event.invitation_locale,
  };
}

/** Penerima contoh untuk pratinjau bila belum ada tamu. */
export const SAMPLE_RECIPIENT = { recipient_name: "Amar Maulana", pax: 2, custom_salutation: "", rsvp: "belum" as const };
