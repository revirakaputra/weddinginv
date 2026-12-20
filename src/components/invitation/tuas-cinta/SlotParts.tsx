// Mesin tuas (slot) orisinal untuk tema Tuas Cinta: digambar dengan CSS, tanpa merek.
import type { ReactNode } from "react";

export type ReelSpin = { value: string; state: "still" | "rolling" | "locked"; tick: number };

// Satu gulungan: selama berputar nilainya berganti cepat (setiap ganti meluncur turun sekejap),
// lalu berhenti di nilai tujuan dengan sedikit pantulan.
export function Reel({ value, state, tick }: ReelSpin) {
  // Hati di gambar mesin sudah tampil saat diam, jadi gulungan dibiarkan transparan.
  const blank = state === "still" && value === "♡";
  return (
    <span className={`tc-reel tc-${state} ${blank ? "tc-blank" : ""}`}>
      <span key={`${tick}-${value}`} className={`tc-sym ${value.length > 2 ? "tc-sym-sm" : ""}`}>{value}</span>
    </span>
  );
}

// Mesin: gambar mesin dari pemilik toko, dengan gulungan dan tuas yang bergerak diletakkan di atasnya.
export function Machine({ reels, pulling, lever, children }: {
  names?: string; reels: [ReelSpin, ReelSpin, ReelSpin]; pulling?: boolean; lever?: ReactNode; children?: ReactNode;
}) {
  return (
    <div className="tc-machine">
      <img className="tc-art" src="/themes/tuas-cinta/mesin.webp" alt="" aria-hidden="true" decoding="async" />
      <div className="tc-window" role="img" aria-label={reels.map((r) => r.value).join(" ")}>
        {reels.map((r, i) => <Reel key={i} {...r} />)}
      </div>
      <div className={`tc-lever ${pulling ? "tc-pull" : ""}`}>{lever ?? <span aria-hidden="true"><span className="tc-rod" /><span className="tc-knob" /></span>}</div>
      {children}
    </div>
  );
}

export function Confetti() {
  return (
    <span className="tc-confetti" aria-hidden="true">
      {Array.from({ length: 26 }, (_, i) => (
        <i key={i} style={{ ["--x" as string]: `${((i * 37) % 100) - 50}vw`, ["--y" as string]: `${-20 - ((i * 53) % 50)}vh`, ["--r" as string]: `${(i * 71) % 360}deg`, ["--t" as string]: `${(i % 7) * 0.04}s`, ["--c" as string]: i % 3 }} />
      ))}
    </span>
  );
}
