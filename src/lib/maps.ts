// Validasi tautan Google Maps dan pembuatan tautan rute.

const SHORT_HOSTS = new Set(["maps.app.goo.gl", "goo.gl"]);
const MAPS_HOSTS = new Set(["maps.google.com", "maps.google.co.id", "google.com", "www.google.com", "google.co.id", "www.google.co.id"]);

export type MapsErr = "invalid" | "https" | "bad" | "googl" | "short" | "notMaps" | "only";
export type MapsCheck = { ok: true; url: string } | { ok: false; error: string; code: MapsErr };

export function validateMapsUrl(raw: string): MapsCheck {
  const s = raw.trim();
  if (!s) return { ok: true, url: "" };
  let u: URL;
  try {
    u = new URL(s);
  } catch {
    return { ok: false, error: "Tautan tidak valid. Salin tautan lengkap dari Google Maps (diawali https://).", code: "invalid" };
  }
  if (u.protocol !== "https:") return { ok: false, error: "Tautan harus diawali https://.", code: "https" };
  if (u.username || u.password || u.port) return { ok: false, error: "Tautan Google Maps tidak valid.", code: "bad" };
  const host = u.hostname.toLowerCase();
  if (SHORT_HOSTS.has(host)) {
    if (host === "goo.gl" && !u.pathname.startsWith("/maps")) return { ok: false, error: "Hanya tautan goo.gl/maps yang didukung.", code: "googl" };
    if (u.pathname.length < 2) return { ok: false, error: "Tautan pendek tidak lengkap.", code: "short" };
    return { ok: true, url: u.toString() };
  }
  if (MAPS_HOSTS.has(host)) {
    const isMapsPath = host.startsWith("maps.") || u.pathname.startsWith("/maps");
    if (!isMapsPath) return { ok: false, error: "Tautan Google bukan tautan Google Maps.", code: "notMaps" };
    return { ok: true, url: u.toString() };
  }
  return { ok: false, error: "Hanya tautan dari Google Maps (google.com/maps atau maps.app.goo.gl) yang diterima.", code: "only" };
}

export function routeUrl(e: { lat: number | null; lng: number | null; maps_url: string; venue_name: string; address: string }) {
  if (e.lat != null && e.lng != null) {
    return `https://www.google.com/maps/dir/?api=1&destination=${e.lat},${e.lng}`;
  }
  if (e.maps_url) return e.maps_url;
  const q = [e.venue_name, e.address].filter(Boolean).join(", ");
  if (!q) return null;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}
