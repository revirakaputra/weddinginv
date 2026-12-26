import type { InvitationData } from "@/components/invitation/InvitationView";
import { salutation, type Locale } from "./format";
import { DEFAULT_MUSIC_URL } from "./music";

function baseSample(theme: InvitationData["theme"], pkg: "klasik" | "potret", locale: Locale): InvitationData {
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
    photoUrl: theme === "cahaya-akad" ? null : pkg === "potret" ? (theme === "bilik-foto" || theme === "kamera-instan" || theme === "tuas-cinta" ? "/themes/bilik-foto/contoh.webp" : "/showcase/couple.svg") : null,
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

export function sampleInvitation(theme: InvitationData["theme"], pkg: "klasik" | "potret", locale: Locale): InvitationData {
  const d = baseSample(theme, pkg, locale);
  const id = locale === "id";
  // Sinema Kita: dua foto contoh dari pemilik toko (hanya untuk draf; tanyakan dulu sebelum tampil di toko).
  if (theme === "sinema-kita") return pkg === "potret" ? {
    ...d,
    photoUrl: null,
    gallery: [
      { url: "/themes/sinema-kita/contoh-potret.webp", focusX: 51, focusY: 36 },
      { url: "/themes/sinema-kita/contoh-padang.webp", focusX: 80, focusY: 45 },
      { url: "/themes/sinema-kita/contoh-padang.webp", focusX: 38, focusY: 66 },
      { url: "/themes/sinema-kita/contoh-padang.webp", focusX: 64, focusY: 40 },
      { url: "/themes/sinema-kita/contoh-padang.webp", focusX: 38, focusY: 60 },
      { url: "/themes/sinema-kita/contoh-potret.webp", focusX: 51, focusY: 36 },
      { url: "/themes/sinema-kita/contoh-potret.webp", focusX: 51, focusY: 36 },
    ],
    video: { kind: "file", url: "/themes/sinema-kita/contoh-video.mp4", type: "video/mp4" },
  } : { ...d, photoUrl: null, gallery: [], video: null };
  // Jalan Berdua: dua foto contoh dalam bingkai sapuan kuas.
  if (theme === "jalan-berdua") return pkg === "potret" ? {
    ...d,
    photoUrl: null,
    gallery: [
      { url: "/themes/sinema-kita/contoh-padang.webp", focusX: 38, focusY: 62 },
      { url: "/themes/sinema-kita/contoh-potret.webp", focusX: 51, focusY: 42 },
    ],
    video: null,
  } : { ...d, photoUrl: null, gallery: [], video: null };
  // Sepucuk Surat (semua warna): dua foto contoh, tampil hitam putih di oval.
  if (theme.startsWith("sepucuk-")) return pkg === "potret" ? {
    ...d,
    photoUrl: null,
    gallery: [
      { url: "/themes/sinema-kita/contoh-potret.webp", focusX: 51, focusY: 42 },
      { url: "/themes/sinema-kita/contoh-padang.webp", focusX: 38, focusY: 62 },
    ],
    video: null,
  } : { ...d, photoUrl: null, gallery: [], video: null };
  // Kabut Pagi: foto contoh yang sama, dengan titik fokus seperti pratinjau yang disetujui.
  if (theme === "kabut-pagi") return pkg === "potret" ? {
    ...d,
    photoUrl: null,
    gallery: [
      { url: "/themes/sinema-kita/contoh-potret.webp", focusX: 51, focusY: 36 },
      { url: "/themes/sinema-kita/contoh-padang.webp", focusX: 38, focusY: 62 },
      { url: "/themes/sinema-kita/contoh-padang.webp", focusX: 69, focusY: 40 },
      { url: "/themes/sinema-kita/contoh-padang.webp", focusX: 83, focusY: 50 },
    ],
    video: { kind: "file", url: "/themes/sinema-kita/contoh-video.mp4", type: "video/mp4" },
  } : { ...d, photoUrl: null, gallery: [], video: null };
  if (theme === "wayang-kulit") return {
    ...d,
    brideName: "Sekar", groomName: "Damar", coupleLabel: "Sekar & Damar",
    venueName: "Pendopo Sekar Melati", address: "Jl. Kenanga No. 12, Yogyakarta",
    extras: {
      ...d.extras,
      brideFull: "Sekar Ayuningtyas", groomFull: "Damar Wicaksono",
      brideParents: id ? "Putri dari Bapak Suryo Atmojo & Ibu Endang Lestari" : "Daughter of Mr. Suryo Atmojo & Mrs. Endang Lestari",
      groomParents: id ? "Putra dari Bapak Bambang Wicaksono & Ibu Sri Wahyuni" : "Son of Mr. Bambang Wicaksono & Mrs. Sri Wahyuni",
    },
  };
  if (theme !== "gapura-bali") return d;
  return {
    ...d,
    brideName: "Ayu", groomName: "Bagus", coupleLabel: "Ayu & Bagus",
    greeting: id
      ? "Atas asung kerta wara nugraha Ida Sang Hyang Widhi Wasa, kami mengundang Bapak/Ibu/Saudara/i untuk hadir di upacara pawiwahan kami."
      : "With joyful hearts, we invite you to our pawiwahan, a Balinese wedding ceremony.",
    timezone: "Asia/Makassar", tzOffsetMin: 480, countdown: `${d.eventDate}T11:00`,
    venueName: "Bale Banjar Sekar Sari", address: "Jl. Cempaka No. 8, Ubud, Gianyar, Bali",
    extras: {
      ...d.extras,
      opening: "Om Swastiastu",
      brideFull: "Ni Luh Ayu Pratiwi", groomFull: "I Wayan Bagus Pratama",
      brideParents: id ? "Putri dari Bapak I Made Arta & Ibu Ni Ketut Sari" : "Daughter of Mr. I Made Arta & Mrs. Ni Ketut Sari",
      groomParents: id ? "Putra dari Bapak I Nyoman Suta & Ibu Ni Wayan Rai" : "Son of Mr. I Nyoman Suta & Mrs. Ni Wayan Rai",
      akad: { ...d.extras.akad, enabled: false },
      gifts: d.extras.gifts.map((g) => ({ ...g, holder: "Ni Luh Ayu Pratiwi" })),
    },
  };
}
