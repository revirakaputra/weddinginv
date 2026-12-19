import { statusLabel, type EventStatus } from "@/lib/format";

/** Deskripsi paket dalam bahasa Inggris untuk area penjual (deskripsi di database berbahasa Indonesia). */
export function packageDescriptionEn(code: string) {
  return code === "potret" ? "Everything in Basic plus a couple cover photo and chat with you." : "Text-only invitation with frame and floral ornaments.";
}

export function StatusBadge({ status }: { status: EventStatus }) {
  const cls = { aktif: "bg-olive-100 text-olive-700", segera: "bg-amber-100 text-amber-800", kedaluwarsa: "bg-stone-200 text-stone-600" }[status];
  return <span className={`badge ${cls}`}>{statusLabel(status, "en")}</span>;
}
export function PackageBadge({ code }: { code: string }) {
  return <span className={`badge ${code === "potret" ? "bg-gold-300/40 text-gold-700" : "bg-ivory-200 text-stone-700"}`}>{code === "potret" ? "Premium" : "Basic"}</span>;
}
export function PaymentBadge({ status }: { status: string }) {
  return status === "lunas" ? <span className="badge bg-emerald-50 text-emerald-700">Paid</span> : <span className="badge bg-red-50 text-red-700">Unpaid</span>;
}
