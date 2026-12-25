import Link from "next/link";
import { notFound } from "next/navigation";
import { getDb } from "@/lib/db";
import { getEvent, getPackage, listGuests, listPackages, themeOptions } from "@/lib/services";
import { eventStatus, formatJam, formatRupiah, formatTanggal, packageName, tzAbbr } from "@/lib/format";
import { PackageBadge, StatusBadge } from "@/components/admin/Badges";
import { OrderConfigForm, AccessLinkForm } from "./Forms";
import ResendEmailForm from "./ResendEmailForm";
import type { CheckoutRow } from "@/lib/store";
import { isGalleryTheme, galleryPhotos, invitationVideo } from "@/lib/gallery";
import GalleryManager from "@/components/dashboard/GalleryManager";
import VideoManager from "@/components/dashboard/VideoManager";

export const metadata = { title: "Order details — Seller Area" };

export default async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = await getDb();
  const ev = await getEvent(db, id);
  if (!ev) notFound();
  const owner = (await db.get<{ email: string; name: string; has_pw: number }>("SELECT email, name, password_hash IS NOT NULL AS has_pw FROM users WHERE id = ?", ev.owner_user_id))!;
  const guests = await listGuests(db, id);
  const packages = (await listPackages(db)).map((p) => ({ code: p.code, name: packageName(p.code, "en") }));
  const themes = await themeOptions(db);
  const co = await db.get<CheckoutRow>("SELECT * FROM checkouts WHERE event_id = ? AND status = 'paid'", id);
  const count = (f: (g: (typeof guests)[number]) => boolean) => guests.filter(f).length;

  return (
    <div className="space-y-6">
      <Link href="/admin" className="text-sm text-olive-700 hover:underline">← Back to dashboard</Link>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-olive-600">Order details</p>
          <h1 className="text-2xl font-bold text-ink">{ev.couple_label}</h1>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <PackageBadge code={ev.package_code} />
            <StatusBadge status={eventStatus(ev.active_until)} />
          </div>
        </div>
        <a href={`/pratinjau/acara/${ev.id}`} target="_blank" className="btn-secondary">Preview invitation ↗</a>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <section className="card p-5">
          <h2 className="font-bold text-ink">Package, quota &amp; active period</h2>
          <p className="mb-4 text-sm text-stone-600">
            Price at order: {formatRupiah(ev.price_idr)} · Ends: <strong>{formatTanggal(ev.active_until, true, "en")}</strong>
          </p>
          <OrderConfigForm eventId={ev.id} packages={packages} themes={themes} theme={ev.theme} pkg={ev.package_code} quota={ev.link_quota} used={guests.length} activeUntil={ev.active_until} />
        </section>

        <div className="space-y-6">
          {co && (
            <section className="card p-5">
              <h2 className="font-bold text-ink">Store purchase</h2>
              <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
                <div><dt className="text-xs text-stone-500">Order no.</dt><dd className="font-mono text-xs">{co.id}</dd></div>
                <div><dt className="text-xs text-stone-500">Paid</dt><dd className="font-semibold">{formatRupiah(co.amount_idr)}{co.discount_code ? ` (code ${co.discount_code})` : ""}</dd></div>
                <div><dt className="text-xs text-stone-500">Method</dt><dd>{co.payment_type ?? "—"}</dd></div>
                <div><dt className="text-xs text-stone-500">Access email</dt><dd>{co.email_sent_at ? "Sent" : <span className="text-amber-700">Not sent{co.email_error ? `: ${co.email_error}` : ""}</span>}</dd></div>
              </dl>
              <ResendEmailForm checkoutId={co.id} />
            </section>
          )}

          <section className="card p-5">
            <h2 className="font-bold text-ink">Client account</h2>
            <p className="mt-1 text-sm">{owner.email}</p>
            <p className="text-xs text-stone-500">{owner.has_pw ? "Password set." : "Has not signed in / no password yet."}</p>
            <AccessLinkForm eventId={ev.id} />
          </section>

          <section className="card p-5">
            <h2 className="font-bold text-ink">Event summary</h2>
            <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
              <div><dt className="text-xs text-stone-500">Schedule</dt><dd>{ev.event_date ? `${formatTanggal(ev.event_date, true, "en")}, ${formatJam(ev.event_time, "en")} ${tzAbbr(ev.timezone)}` : "Not set"}</dd></div>
              <div><dt className="text-xs text-stone-500">Venue</dt><dd>{ev.venue_name || "Not set"}</dd></div>
              <div><dt className="text-xs text-stone-500">Links used</dt><dd className="font-semibold">{guests.length} of {ev.link_quota}</dd></div>
              <div><dt className="text-xs text-stone-500">Sent</dt><dd>{count((g) => !!g.sent_at)}</dd></div>
              <div><dt className="text-xs text-stone-500">Attending / Not</dt><dd>{count((g) => g.rsvp === "hadir")} / {count((g) => g.rsvp === "tidak")} invitations</dd></div>
              <div><dt className="text-xs text-stone-500">Cover photo</dt><dd>{ev.photo_path ? "Uploaded" : "None yet"}</dd></div>
            </dl>
            <p className="mt-3 text-xs text-stone-500">Guest data is managed by the client. Previewing does not activate or lock guest links.</p>
          </section>
          {isGalleryTheme(ev.theme) && (await getPackage(db, ev.package_code))?.allows_photo ? (
            <>
              <GalleryManager theme={ev.theme} eventId={ev.id} photos={await galleryPhotos(db, ev.id)} english />
              <VideoManager eventId={ev.id} youtube={ev.video_youtube} english
                fileUrl={(() => { const v = invitationVideo(ev); return v?.kind === "file" ? v.url : null; })()} />
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
