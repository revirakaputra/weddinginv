"use client";

import { useState, useTransition } from "react";
import { setThemeAction } from "@/app/dashboard/actions";
import type { Theme } from "@/lib/services";
import { useLocale } from "./Locale";

const TEXT = {
  id: {
    title: "Tema undangan",
    body: "Pilih tampilan halaman tamu. Bisa diganti kapan saja; tamu langsung melihat tema baru.",
    klasik: ["Klasik", "Kertas krem, ornamen batik & bunga emas."],
    burgundy: ["Vintage Burgundy", "Intro pintu kayu 3D yang terbuka, bunga marun, partikel emas."],
    "tirai-beludru": ["Tirai Beludru", "Tirai marun tersibak dari bawah, menampilkan ruang pesta bercahaya lilin."],
    "taman-pegunungan": ["Taman Pegunungan", "Pepohonan membuka jalan ke rumah panggung dan lembah berkabut."],
    minangkabau: ["Adat Minangkabau", "Pintu ukir, Rumah Gadang, dan potret terpisah untuk kedua mempelai."],
    preview: "Lihat di Pratinjau setelah memilih.",
  },
  en: {
    title: "Invitation theme",
    body: "Choose how the guest page looks. You can change it anytime; guests see the new theme right away.",
    klasik: ["Classic", "Cream paper, batik ornaments & gold flowers."],
    burgundy: ["Vintage Burgundy", "3D wooden door intro, burgundy florals, golden particles."],
    "tirai-beludru": ["Velvet Curtain", "Burgundy curtains pull away from the hem to reveal a candlelit ballroom."],
    "taman-pegunungan": ["Mountain Garden", "A leafy grove opens onto a stilt house and a misty valley."],
    minangkabau: ["Minangkabau Heritage", "Carved doors, a Rumah Gadang, and individual portraits."],
    preview: "Check it in Preview after choosing.",
  },
} as const;

const backgrounds: Record<Theme, string> = {
  minangkabau: "url(/themes/minangkabau/landskap-utama.webp)",
  klasik: "linear-gradient(160deg,#fdfaf3,#efe4cc)",
  burgundy: "url(/themes/burgundy/latar-burgundy.webp)",
  "tirai-beludru": "url(/themes/tirai-beludru/curtain.webp)",
  "taman-pegunungan": "url(/themes/taman-pegunungan/pegunungan.webp)",
};

export default function ThemePicker({ value }: { value: Theme }) {
  const locale = useLocale();
  const t = TEXT[locale];
  const [cur, setCur] = useState<Theme>(value);
  const [msg, setMsg] = useState<{ ok?: string; error?: string } | null>(null);
  const [pending, start] = useTransition();

  function choose(v: Theme) {
    if (v === cur) return;
    const prev = cur;
    setCur(v);
    setMsg(null);
    start(async () => {
      const r = await setThemeAction(v);
      if (r.error) setCur(prev);
      setMsg(r);
    });
  }

  return (
    <section className="card space-y-3 p-5" aria-labelledby="theme-title">
      <div>
        <h2 id="theme-title" className="font-bold text-ink">{t.title}</h2>
        <p className="text-sm text-stone-600">{t.body}</p>
      </div>
      <div role="radiogroup" aria-labelledby="theme-title" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {(Object.keys(backgrounds) as Theme[]).map((v) => (
          <button
            key={v}
            type="button"
            role="radio"
            aria-checked={cur === v}
            disabled={pending}
            onClick={() => choose(v)}
            className={`flex items-center gap-3 rounded-xl border p-3 text-left transition ${cur === v ? "border-olive-600 ring-2 ring-olive-600/30" : "border-stone-200 hover:bg-stone-50"}`}
          >
            <span
              aria-hidden
              className="h-16 w-12 shrink-0 rounded-md border border-stone-200 bg-cover bg-center"
              style={{ backgroundImage: backgrounds[v] }}
            >
              {v === "burgundy" && <img src="/themes/burgundy/pintu-mahoni.webp" alt="" className="h-full w-full object-contain p-1" />}
            </span>
            <span>
              <span className="block font-semibold text-ink">{t[v][0]}</span>
              <span className="block text-xs text-stone-600">{t[v][1]}</span>
            </span>
          </button>
        ))}
      </div>
      {msg?.ok && <p role="status" className="text-sm text-olive-700">{msg.ok} {t.preview}</p>}
      {msg?.error && <p role="alert" className="text-sm text-red-700">{msg.error}</p>}
    </section>
  );
}
