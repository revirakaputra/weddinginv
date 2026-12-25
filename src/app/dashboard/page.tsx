import { getDb } from "@/lib/db";
import { currentLocale, requireClientEvent } from "@/lib/auth";
import { getPackage, usedLinks } from "@/lib/services";
import { formatTanggal, eventStatus, packageName } from "@/lib/format";
import { dashT } from "@/lib/i18n/dash";
import InvitationLanguage from "@/components/dashboard/InvitationLanguage";
import ThemePicker from "@/components/dashboard/ThemePicker";
import ExtrasForm from "@/components/dashboard/ExtrasForm";
import MusicManager from "@/components/dashboard/MusicManager";
import { parseExtras } from "@/lib/extras";
import { musicUrl } from "@/lib/music";
import { portraitUrls } from "@/lib/photos";
import PortraitManager from "@/components/dashboard/PortraitManager";
import { photoUrl } from "@/lib/view";
import EventForm from "@/components/dashboard/EventForm";
import PhotoManager from "@/components/dashboard/PhotoManager";
import { selectEventAction } from "./actions";
import GalleryManager from "@/components/dashboard/GalleryManager";
import VideoManager from "@/components/dashboard/VideoManager";
import { isGalleryTheme, galleryPhotos, invitationVideo } from "@/lib/gallery";
import BuyerChat from "@/components/chat/BuyerChat";

export async function generateMetadata() {
  return { title: dashT((await currentLocale())).metaTitle.event };
}

export default async function AcaraSaya() {
  const { user, event, events } = await requireClientEvent();
  const l = user.locale ?? "id";
  const t = dashT(l);
  const db = await getDb();
  const pkg = (await getPackage(db, event.package_code))!;
  const status = eventStatus(event.active_until);
  const used = await usedLinks(db, event.id);

  return (
    <div className="space-y-5">
      {events.length > 1 && (
        <form action={selectEventAction} className="card flex flex-wrap items-end gap-2 p-3">
          <div className="flex-1">
            <label htmlFor="eventId" className="label">{t.event.choose}</label>
            <select id="eventId" name="eventId" defaultValue={event.id} className="input">
              {events.map((e) => <option key={e.id} value={e.id}>{e.couple_label}</option>)}
            </select>
          </div>
          <button className="btn-secondary">{t.event.open}</button>
        </form>
      )}

      <section className="card flex flex-wrap items-center gap-x-6 gap-y-2 p-4">
        <div>
          <p className="text-xs text-stone-500">{t.event.activePackage}</p>
          <p className="font-semibold text-olive-800">{packageName(pkg.code, l)}</p>
        </div>
        <div>
          <p className="text-xs text-stone-500">{t.event.links}</p>
          <p className="font-semibold">{t.event.usedOf(used, event.link_quota)}</p>
        </div>
        <div>
          <p className="text-xs text-stone-500">{t.event.activeUntil}</p>
          <p className={`font-semibold ${status === "kedaluwarsa" ? "text-red-700" : status === "segera" ? "text-amber-700" : ""}`}>
            {formatTanggal(event.active_until, true, l)}{status === "kedaluwarsa" ? t.event.ended : ""}
          </p>
        </div>
      </section>

      <div>
        <h1 className="text-2xl font-bold text-ink">{t.event.title}</h1>
        <p className="text-sm text-stone-600">{t.event.subtitle}</p>
      </div>

      <ThemePicker value={event.theme} />

      {pkg.allows_chat ? (
        <BuyerChat key={event.id} eventId={event.id} english={l === "en"}
            hint={l === "en" ? "This chat is answered during working hours, 09:00–17:00 WIB." : "Chat ini akan dibalas pada jam kerja, 09.00–17.00 WIB."}
            labels={l === "en"
              ? { placeholder: "Write a message…", send: "Send", sending: "Sending…", empty: "No messages yet.", me: "You", them: "Seller", failed: "The message could not be sent. Try again." }
              : { placeholder: "Tulis pesan…", send: "Kirim", sending: "Mengirim…", empty: "Belum ada pesan.", me: "Anda", them: "Penjual", failed: "Pesan gagal terkirim. Coba lagi." }} />
      ) : null}
      <InvitationLanguage value={event.invitation_locale} />
      <MusicManager mode={event.music_mode} hasCustom={!!event.music_path} previewUrl={musicUrl(event)} />

      {pkg.allows_photo && isGalleryTheme(event.theme) ? (
        <>
          <GalleryManager key={event.id} theme={event.theme} eventId={event.id} photos={await galleryPhotos(db, event.id)} english={l === "en"} />
          <VideoManager key={`v-${event.id}`} eventId={event.id} youtube={event.video_youtube}
            fileUrl={(() => { const v = invitationVideo(event); return v?.kind === "file" ? v.url : null; })()} english={l === "en"} />
        </>
      ) : pkg.allows_photo ? (event.theme === "minangkabau" ? (
        <PortraitManager photos={await portraitUrls(db, event.id)} />
      ) : (
        <PhotoManager url={photoUrl(event)} focusX={event.photo_focus_x} focusY={event.photo_focus_y} />
      )) : (
        <section className="card border-dashed p-4 text-sm text-stone-600">
          {t.event.classicNote}
        </section>
      )}

      <EventForm
        mapsKey={process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || ""}
        initial={{
          brideName: event.bride_name,
          groomName: event.groom_name,
          greeting: event.greeting,
          eventDate: event.event_date ?? "",
          eventTime: event.event_time ?? "",
          timezone: event.timezone,
          venueName: event.venue_name,
          address: event.address,
          mapsUrl: event.maps_url,
          lat: event.lat,
          lng: event.lng,
          helpWhatsapp: event.help_whatsapp,
        }}
      />
      <ExtrasForm initial={parseExtras(event.extras)} />
    </div>
  );
}
