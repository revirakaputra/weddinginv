import type { InvitationData } from "@/components/invitation/InvitationView";
import { salutation, type Locale } from "./format";
import { DEFAULT_MUSIC_URL } from "./music";

export function sampleInvitation(theme: InvitationData["theme"], pkg: "klasik" | "potret", locale: Locale): InvitationData {
  const d = new Date(Date.now() + 75 * 86400000);
  const date = d.toISOString().slice(0, 10);
  const id = locale === "id";
  const minang = theme === "minangkabau";
  return {
    packageCode: pkg,
    theme,
    brideName: minang ? "Nara" : "Rani",
    groomName: minang ? "Rafi" : "Arga",
    coupleLabel: minang ? "Nara & Rafi" : "Rani & Arga",
    greeting: id
      ? "Dengan memohon rahmat Tuhan, kami bermaksud mengundang Bapak/Ibu/Saudara/i untuk hadir di hari bahagia kami."
      : "With joyful hearts, we request the pleasure of your company on our wedding day.",
    eventDate: date,
    eventTime: "11:00",
    timezone: "Asia/Jakarta",
    venueName: "Pendopo Sekar Melati",
    address: "Jl. Kenanga Raya No. 12, Jakarta Selatan",
    routeUrl: null,
    photoUrl: pkg === "potret" ? "/showcase/couple.svg" : null,
    portraits: minang && pkg === "potret" ? { bride: "/themes/minangkabau/potret-nara.webp", groom: "/themes/minangkabau/potret-rafi.webp" } : undefined,
    focusX: 50,
    focusY: 35,
    salutation: salutation("Amar Maulana", 2, "", locale),
    pax: 2,
    rsvp: "belum",
    locale,
    extras: {
      opening: id ? "Assalamu'alaikum Wr. Wb." : "",
      brideFull: minang ? "Nara Ayuning Putri" : "Rani Puspitasari",
      groomFull: minang ? "Rafi Aditya Pratama" : "Arga Wiratama",
      brideParents: id ? "Putri dari Bapak Hartono & Ibu Sri" : "Daughter of Mr. Hartono & Mrs. Sri",
      groomParents: id ? "Putra dari Bapak Wijaya & Ibu Lestari" : "Son of Mr. Wijaya & Mrs. Lestari",
      akad: { enabled: true, date, time: "08:00", venue: "Masjid Al-Ikhlas", address: "Jl. Melati No. 3, Jakarta Selatan", mapsUrl: "" },
      livestreamUrl: "https://youtube.com/",
      story: [
        { title: id ? "Pertama bertemu" : "How we met", date: "2019", text: id ? "Bertemu di perpustakaan kampus." : "We met at the campus library." },
        { title: id ? "Lamaran" : "The proposal", date: "2025", text: id ? "Di tepi pantai saat senja." : "On the beach at sunset." },
      ],
      gifts: [{ bank: "BCA", number: "1234567890", holder: minang ? "Nara Ayuning Putri" : "Rani Puspitasari" }],
      wishesEnabled: true,
    },
    akadRouteUrl: null,
    countdown: `${date}T08:00`,
    tzOffsetMin: 420,
    calendarUrl: null,
    musicUrl: DEFAULT_MUSIC_URL,
    wishes: [{ id: "contoh-1", name: "Budi & Partner", message: id ? "Selamat menempuh hidup baru!" : "Congratulations to you both!", created_at: new Date().toISOString() }],
  };
}
