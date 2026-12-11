import { STATUS_LABEL, type EventStatus } from "@/lib/format";

export function StatusBadge({ status }: { status: EventStatus }) {
  const cls = { aktif: "bg-olive-100 text-olive-700", segera: "bg-amber-100 text-amber-800", kedaluwarsa: "bg-stone-200 text-stone-600" }[status];
  return <span className={`badge ${cls}`}>{STATUS_LABEL[status]}</span>;
}
export function PackageBadge({ code }: { code: string }) {
  return <span className={`badge ${code === "potret" ? "bg-gold-300/40 text-gold-700" : "bg-ivory-200 text-stone-700"}`}>{code === "potret" ? "Potret" : "Klasik"}</span>;
}
export function PaymentBadge({ status }: { status: string }) {
  return status === "lunas" ? <span className="badge bg-emerald-50 text-emerald-700">Lunas</span> : <span className="badge bg-red-50 text-red-700">Belum bayar</span>;
}
