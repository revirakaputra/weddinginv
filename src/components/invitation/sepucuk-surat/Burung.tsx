// Burung layang-layang Sepucuk Surat: markup saja (bisa dirender di server). Gerakannya diatur SuratStage.
// Lembar gerak 3120x416: 13 posisi (12 kepak + 1 melayang) x 2 sudut (samping, belakang). Burungnya buatan sendiri.
import type { SuratWarna } from "./warna";

/** Warna dengan kertas gelap: burung di halaman memakai versi terang. */
const GELAP: SuratWarna[] = ["hitam", "maroon", "midnight", "cokelat"];
export const birdSheet = (w: SuratWarna, sisi: "meja" | "halaman") =>
  `/themes/sepucuk-surat/burung/${w}-${sisi === "halaman" && GELAP.includes(w) ? "kertas" : "meja"}.webp`;

export default function Burung({ warna, n, sisi, className, id }: { warna: SuratWarna; n: number; sisi: "meja" | "halaman"; className: string; id?: string }) {
  return (
    <div className={className} id={id} aria-hidden="true">
      {Array.from({ length: n }, (_, i) => (
        <span key={i} className="brg"><i><img src={birdSheet(warna, sisi)} alt="" decoding="async" /></i></span>
      ))}
    </div>
  );
}
