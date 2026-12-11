// Data demo KHUSUS development. Aman dijalankan berulang (idempoten).
import sharp from "sharp";
import { openDb } from "../src/lib/db";
import { addDays, todayWib } from "../src/lib/format";
import { addGuests, createAdmin, createOrder, listGuests, setPassword, updateEventDetails } from "../src/lib/services";
import { saveCoverPhoto } from "../src/lib/photos";

if (process.env.NODE_ENV === "production" && process.env.ALLOW_DEMO_SEED !== "1") {
  console.error("Ditolak: seed demo tidak dijalankan di production.");
  process.exit(1);
}

const APP = (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");
let db: Awaited<ReturnType<typeof openDb>>;

// Ilustrasi orisinal (dibuat dari SVG di skrip ini) sebagai foto demo — bebas lisensi pihak ketiga.
function demoPhotoSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1500" viewBox="0 0 1200 1500">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6e7c8"/><stop offset="0.6" stop-color="#e9c99a"/><stop offset="1" stop-color="#b9a27a"/></linearGradient>
    <radialGradient id="sun" cx="0.5" cy="0.38" r="0.35"><stop offset="0" stop-color="#fff6dc"/><stop offset="1" stop-color="#fff6dc" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="1200" height="1500" fill="url(#sky)"/>
  <rect width="1200" height="1500" fill="url(#sun)"/>
  <path d="M0 1150 C 300 1080, 500 1120, 700 1090 S 1100 1060, 1200 1100 V1500 H0Z" fill="#7d8656"/>
  <path d="M0 1260 C 350 1200, 700 1250, 1200 1210 V1500 H0Z" fill="#5d6740"/>
  <g fill="#3b3527">
    <circle cx="520" cy="470" r="78"/>
    <path d="M430 560 Q520 530 610 560 L650 900 Q520 940 400 900 Z"/>
    <path d="M400 880 Q520 920 650 880 L720 1250 Q520 1300 330 1250 Z" fill="#fbf6ea"/>
    <circle cx="700" cy="450" r="74"/>
    <path d="M620 540 Q700 515 790 540 L800 1240 L740 1240 L705 900 L680 1240 L615 1240 Z" fill="#2f3a28"/>
  </g>
  <path d="M440 520 Q520 420 600 520" fill="#fbf6ea" opacity="0.85"/>
</svg>`;
}

async function main() {
  db = await openDb();
  await createAdmin(db, "admin@undangan.test", "Penjual Demo", "admin12345");

  const eventDate = addDays(todayWib(), 45);

  // --- Acara Potret: Rani & Arga ---
  const potret = await createOrder(db, {
    coupleLabel: "Rani & Arga",
    clientEmail: "rani.arga@contoh.test",
    packageCode: "potret",
    linkQuota: 10,
    eventDate,
    idempotencyKey: "demo-potret",
  });
  if (!potret.duplicate) {
    await setPassword(db, potret.userId, "client12345");
    await updateEventDetails(db, potret.eventId, {
      brideName: "Rani Puspitasari",
      groomName: "Arga Wiratama",
      greeting: "Dengan memohon rahmat dan ridho Allah SWT, kami bermaksud mengundang Bapak/Ibu/Saudara/i untuk hadir di hari bahagia kami.",
      eventDate,
      eventTime: "10:00",
      timezone: "Asia/Jakarta",
      venueName: "Pendopo Sekar Melati",
      address: "Jl. Kenanga Raya No. 12, Kel. Cipete Selatan\nKec. Cilandak, Jakarta Selatan 12410",
      mapsUrl: "https://maps.app.goo.gl/demoRaniArga",
      lat: -6.2766,
      lng: 106.8016,
      helpWhatsapp: "6281234567890",
    });
    const png = await sharp(Buffer.from(demoPhotoSvg())).png().toBuffer();
    await saveCoverPhoto(db, potret.eventId, png, "image/png");
    await db.run("UPDATE events SET photo_focus_x = 52, photo_focus_y = 32 WHERE id = ?", potret.eventId);
    await addGuests(db, potret.eventId, [
      { name: "Sinta Dewi", pax: 1 },
      { name: "Budi Santoso", pax: 2 },
      { name: "Bapak Hartono", pax: 4 },
    ]);
  }

  // --- Acara Klasik: client kedua (untuk uji isolasi) ---
  const klasik = await createOrder(db, {
    coupleLabel: "Laras & Dimas",
    clientEmail: "laras.dimas@contoh.test",
    packageCode: "klasik",
    linkQuota: 10,
    eventDate: addDays(todayWib(), 60),
    idempotencyKey: "demo-klasik",
  });
  if (!klasik.duplicate) {
    await setPassword(db, klasik.userId, "client12345");
    await updateEventDetails(db, klasik.eventId, {
      brideName: "Larasati Kusumawardhani",
      groomName: "Dimas Prasetyo Nugroho",
      greeting: "Merupakan suatu kehormatan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.",
      eventDate: addDays(todayWib(), 60),
      eventTime: "19:00",
      timezone: "Asia/Makassar",
      venueName: "Gedung Serbaguna Cendana",
      address: "Jl. Pettarani No. 88\nMakassar, Sulawesi Selatan",
      mapsUrl: "",
      lat: null,
      lng: null,
      helpWhatsapp: "",
    });
    await addGuests(db, klasik.eventId, [
      { name: "Rina Marlina", pax: 1 },
      { name: "Yoga Pratama", pax: 2 },
      { name: "Keluarga Bapak Sutrisno Wibowo Hadikusumo", pax: 4 },
    ]);
  }

  const out = async (label: string, eventId: string) => {
    console.log(`\n${label}`);
    for (const g of await listGuests(db, eventId)) console.log(`  - ${g.recipient_name} (${g.pax} orang): ${APP}/u/${g.token}`);
  };
  console.log("Seed demo selesai.");
  console.log(`Penjual : admin@undangan.test / admin12345  -> ${APP}/admin`);
  console.log(`Client A: rani.arga@contoh.test / client12345 (Potret) -> ${APP}/dashboard`);
  console.log(`Client B: laras.dimas@contoh.test / client12345 (Klasik) -> ${APP}/dashboard`);
  await out("Link tamu Rani & Arga (Potret):", potret.eventId);
  await out("Link tamu Laras & Dimas (Klasik):", klasik.eventId);
  db.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
