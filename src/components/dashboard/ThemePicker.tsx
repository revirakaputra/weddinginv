"use client";

import type { Theme } from "@/lib/services";
import { useLocale } from "./Locale";

const TEXT = {
  id: {
    title: "Tema undangan",
    body: "Tampilan halaman tamu sesuai desain yang Anda beli. Hubungi penjual bila ingin mengganti desain.",
    "sakura-fuji": ["Sakura Fuji", "Panel shoji, senja merah muda di Gunung Fuji, dan kelopak sakura dengan kedalaman 3D."],
    "taman-kertas": ["Taman Kertas", "Bunga kertas raksasa mekar dan membawa tamu ke taman 3D dengan gazebo."],
    "malam-lentera": ["Malam Lentera", "Lentera kertas terbuka ke danau malam, bale kambang, dan ratusan lentera terbang."],
    "gapura-bali": ["Gapura Bali", "Candi bentar terbelah ke jalan berpenjor, pura meru, sawah terasering, dan Gunung Agung."],
    "wayang-kulit": ["Wayang Kulit", "Gunungan terbelah di depan kelir ke halaman keraton, pendopo joglo, dan sepasang wayang pengantin."],
    "panggung-cat-air": ["Panggung Cat Air", "Tirai merah cat air terangkat ke gapura batu, nama tertulis seperti kaligrafi, dan merpati membawa tanggal."],
    "cahaya-akad": ["Cahaya Akad", "Pintu gading terbuka, cahaya pagi masuk, nama tertulis seperti goresan tinta, dan Ar-Rum 21 muncul baris demi baris."],
    "sinema-kita": ["Sinema Kita", "Foto kalian sendiri jadi latar penuh tiap bagian, pasangan selalu di tengah, ditambah video prewedding dengan suara."],
    "kabut-pagi": ["Kabut Pagi", "Foto kalian yang terang jadi latar penuh, kabut putih lembut di balik tulisan, dan intro nama yang muncul perlahan."],
    "sepucuk-putih": ["Sepucuk Surat Putih", "Kartu vintage dalam amplop putih yang terbuka saat segelnya diketuk, nama melengkung, dan foto hitam putih di bingkai oval."],
    "sepucuk-hitam": ["Sepucuk Surat Hitam", "Kartu vintage dalam amplop hitam yang terbuka saat segelnya diketuk, nama melengkung, dan foto hitam putih di bingkai oval."],
    "sepucuk-maroon": ["Sepucuk Surat Merah Maroon", "Kartu vintage dalam amplop merah maroon yang terbuka saat segelnya diketuk, nama melengkung, dan foto hitam putih di bingkai oval."],
    "sepucuk-midnight": ["Sepucuk Surat Midnight Blue", "Kartu vintage dalam amplop midnight blue yang terbuka saat segelnya diketuk, nama melengkung, dan foto hitam putih di bingkai oval."],
    "sepucuk-pink": ["Sepucuk Surat Soft Pink", "Kartu vintage dalam amplop soft pink yang terbuka saat segelnya diketuk, nama melengkung, dan foto hitam putih di bingkai oval."],
    "jalan-berdua": ["Jalan Berdua", "Lukisan taman dengan mobil pengantin yang menjauh di jalan, nama ditulis dengan pena, dan foto dalam bingkai sapuan kuas."],
    "sepucuk-cokelat": ["Sepucuk Surat Dark Brown", "Kartu vintage dalam amplop dark brown yang terbuka saat segelnya diketuk, nama melengkung, dan foto hitam putih di bingkai oval."],
    "tuas-cinta": ["Tuas Cinta", "Tarik tuas mesin sekali untuk tanggal pernikahan, sekali lagi untuk inisial pasangan, lalu konfeti."],
    "kamera-instan": ["Kamera Instan", "Kilat menyala, kamera instan memotret, lalu satu cetakan foto besar keluar dan perlahan jadi."],
    "bilik-foto": ["Photo Booth", "Mesin bilik foto mencetak strip foto hitam-putih, lalu amplop terbuka menjadi kolase kartu."],
    klasik: ["Klasik", "Kertas krem, ornamen batik & bunga emas."],
    burgundy: ["Vintage Burgundy", "Intro pintu kayu 3D yang terbuka, bunga marun, partikel emas."],
    "tirai-beludru": ["Tirai Beludru", "Tirai marun tersibak dari bawah, menampilkan ruang pesta bercahaya lilin."],
    "taman-pegunungan": ["Taman Pegunungan", "Pepohonan membuka jalan ke rumah panggung dan lembah berkabut."],
    minangkabau: ["Adat Minangkabau", "Pintu ukir, Rumah Gadang, dan potret terpisah untuk kedua mempelai."],
  },
  en: {
    title: "Invitation theme",
    body: "Your guest page uses the design you bought. Contact the seller if you want to change the design.",
    "sakura-fuji": ["Sakura Fuji", "Shoji panels, pink twilight over Mount Fuji, and drifting petals in 3D."],
    "taman-kertas": ["Paper Garden", "A giant paper flower blooms and leads guests into a 3D garden with a gazebo."],
    "malam-lentera": ["Lantern Night", "A paper lantern opens onto a night lake, a floating pavilion, and hundreds of rising lanterns."],
    "gapura-bali": ["Bali Gateway", "A split temple gate opens onto penjor poles, a meru shrine, rice terraces, and Mount Agung."],
    "wayang-kulit": ["Shadow Puppet", "A gunungan puppet splits open onto a Javanese palace courtyard with a bridal pair of puppets."],
    "panggung-cat-air": ["Watercolor Stage", "A red watercolor curtain rises on a stone arch, names write in like calligraphy, and doves carry the date."],
    "cahaya-akad": ["Cahaya Akad", "An ivory door opens to morning light, names write in like ink, and Ar-Rum 21 appears line by line."],
    "sinema-kita": ["Sinema Kita", "Your own photos fill every section with the couple kept centred, plus a prewedding video with sound."],
    "kabut-pagi": ["Kabut Pagi", "Your own bright photos fill the screen, with a soft white mist behind the words and names that fade in."],
    "sepucuk-putih": ["Sepucuk Surat Putih", "A vintage card in a white envelope that opens when the seal is tapped, with curved names and black-and-white oval photos."],
    "sepucuk-hitam": ["Sepucuk Surat Hitam", "A vintage card in a black envelope that opens when the seal is tapped, with curved names and black-and-white oval photos."],
    "sepucuk-maroon": ["Sepucuk Surat Merah Maroon", "A vintage card in a maroon envelope that opens when the seal is tapped, with curved names and black-and-white oval photos."],
    "sepucuk-midnight": ["Sepucuk Surat Midnight Blue", "A vintage card in a midnight blue envelope that opens when the seal is tapped, with curved names and black-and-white oval photos."],
    "sepucuk-pink": ["Sepucuk Surat Soft Pink", "A vintage card in a soft pink envelope that opens when the seal is tapped, with curved names and black-and-white oval photos."],
    "jalan-berdua": ["Jalan Berdua", "A painted garden where the wedding car drives off down the road, names written in pen, and photos in brushstroke frames."],
    "sepucuk-cokelat": ["Sepucuk Surat Dark Brown", "A vintage card in a dark brown envelope that opens when the seal is tapped, with curved names and black-and-white oval photos."],
    "tuas-cinta": ["Lucky Lever", "Pull the lever once for the wedding date, once more for the couple's initials, then confetti."],
    "kamera-instan": ["Instant Camera", "The flash fires, an instant camera takes one shot, and a single large print slides out and develops."],
    "bilik-foto": ["Photo Booth", "A photo booth prints a black-and-white strip, then an envelope opens into a collage of cards."],
    klasik: ["Classic", "Cream paper, batik ornaments & gold flowers."],
    burgundy: ["Vintage Burgundy", "3D wooden door intro, burgundy florals, golden particles."],
    "tirai-beludru": ["Velvet Curtain", "Burgundy curtains pull away from the hem to reveal a candlelit ballroom."],
    "taman-pegunungan": ["Mountain Garden", "A leafy grove opens onto a stilt house and a misty valley."],
    minangkabau: ["Minangkabau Heritage", "Carved doors, a Rumah Gadang, and individual portraits."],
  },
} as const;

const backgrounds: Record<Theme, string> = {
  "sakura-fuji": "url(/themes/sakura/fuji.webp)",
  "taman-kertas": "url(/themes/taman-kertas/sampul.webp)",
  "malam-lentera": "url(/themes/malam-lentera/sampul.webp)",
  "gapura-bali": "url(/themes/gapura-bali/sampul.webp)",
  "wayang-kulit": "url(/themes/wayang-kulit/sampul.webp)",
  "panggung-cat-air": "url(/themes/panggung-cat-air/sampul.webp)",
  "bilik-foto": "url(/themes/bilik-foto/sampul.webp)",
  "kamera-instan": "url(/themes/kamera-instan/sampul.webp)",
  "tuas-cinta": "url(/themes/tuas-cinta/sampul.webp)",
  "cahaya-akad": "url(/themes/cahaya-akad/sampul.webp)",
  "sinema-kita": "url(/themes/sinema-kita/sampul.webp)",
  "kabut-pagi": "url(/themes/kabut-pagi/sampul.webp)",
  "sepucuk-putih": "url(/themes/sepucuk-surat/putih/sampul.webp)",
  "sepucuk-hitam": "url(/themes/sepucuk-surat/hitam/sampul.webp)",
  "sepucuk-maroon": "url(/themes/sepucuk-surat/maroon/sampul.webp)",
  "sepucuk-midnight": "url(/themes/sepucuk-surat/midnight/sampul.webp)",
  "sepucuk-pink": "url(/themes/sepucuk-surat/pink/sampul.webp)",
  "sepucuk-cokelat": "url(/themes/sepucuk-surat/cokelat/sampul.webp)",
  "jalan-berdua": "url(/themes/jalan-berdua/sampul.webp)",
  minangkabau: "url(/themes/minangkabau/landskap-utama.webp)",
  klasik: "linear-gradient(160deg,#fdfaf3,#efe4cc)",
  burgundy: "url(/themes/burgundy/latar-burgundy.webp)",
  "tirai-beludru": "url(/themes/tirai-beludru/sampul.webp)",
  "taman-pegunungan": "url(/themes/taman-pegunungan/pegunungan.webp)",
};

/** Tema undangan (hanya tampil): terkunci pada desain yang dibeli saat checkout. */
export default function ThemePicker({ value }: { value: Theme }) {
  const locale = useLocale();
  const t = TEXT[locale];
  return (
    <section className="card space-y-3 p-5" aria-labelledby="theme-title">
      <div>
        <h2 id="theme-title" className="font-bold text-ink">{t.title}</h2>
        <p className="text-sm text-stone-600">{t.body}</p>
      </div>
      <div className="flex items-center gap-3 rounded-xl border border-olive-600 p-3 sm:max-w-sm">
        <span aria-hidden className="h-16 w-12 shrink-0 rounded-md border border-stone-200 bg-cover bg-center" style={{ backgroundImage: backgrounds[value] }}>
          {value === "burgundy" && <img src="/themes/burgundy/pintu-mahoni.webp" alt="" className="h-full w-full object-contain p-1" />}
        </span>
        <span>
          <span className="block font-semibold text-ink">{t[value][0]}</span>
          <span className="block text-xs text-stone-600">{t[value][1]}</span>
        </span>
      </div>
    </section>
  );
}
