// Mesin Tuas Cinta disusun dari bagian-bagian gambar pemilik toko (public/themes/tuas-cinta, dipotong oleh
// scripts/assets/tuas-cinta-bagian.mjs): badan, tiga gulungan, tiga tombol, lampu lengkung, dudukan, batang, dan bola tuas.
// Setiap bagian berdiri sendiri supaya bisa digerakkan sendiri-sendiri. Posisi dalam persen dari kanvas 870 x 1066.
import type { CSSProperties, ReactNode } from "react";

export const ART = "/themes/tuas-cinta";
export const HEART = "♡";

// Titik lampu di lengkung atas, urut dari kiri bawah ke kanan bawah (untuk nyala berurutan).
const BULBS: [number, number][] = [[11.95, 34.05], [10.57, 31.71], [11.95, 27.11], [14.94, 22.8], [19.31, 19.32], [24.48, 16.51], [30.23, 14.73], [36.44, 13.51], [42.99, 13.23], [49.2, 13.41], [55.4, 14.54], [61.38, 16.23], [66.78, 19.14], [71.03, 22.8], [74.14, 27.02], [75.63, 31.8], [75.29, 34.05]];
const REELS = [{ left: 7.82, width: 22.07 }, { left: 32.53, width: 21.72 }, { left: 56.78, width: 21.84 }];
const BUTTONS = [12.7, 39.08, 64.2];

function Symbol({ value }: { value: string }) {
  if (value === HEART) return <img className="tc-heart" src={`${ART}/hati.webp`} alt="" />;
  return <span className={value.length > 2 ? "tc-sym tc-sym-sm" : "tc-sym"}>{value}</span>;
}

export type ReelSpin = {
  /** nilai akhir */ value: string;
  /** nilai awal sebelum berputar */ from?: string;
  /** isi acak yang lewat saat berputar */ fill?: string[];
  /** nomor putaran; 0 = diam */ spin: number;
};

// Satu gulungan: kolom simbol yang digulir vertikal, mempercepat lalu melambat, dan berhenti dengan sedikit pantulan.
export function Reel({ value, from, fill = [], spin, index }: ReelSpin & { index: number }) {
  const items = spin ? [from ?? HEART, ...fill, value] : [value];
  const n = items.length - 1;
  const style = { left: `${REELS[index].left}%`, width: `${REELS[index].width}%`, ["--w" as string]: REELS[index].width, ["--end" as string]: `${(-n / (n + 1)) * 100}%`, ["--dur" as string]: `${1.5 + index * 0.45}s` } as CSSProperties;
  return (
    <span className="tc-reel" style={style}>
      <span key={spin} className={`tc-col ${spin ? "tc-spinning" : ""}`}>
        {items.map((s, i) => <span key={i} className="tc-cell"><Symbol value={s} /></span>)}
      </span>
      <span className="tc-shade" aria-hidden="true" />
    </span>
  );
}

export function Machine({ reels, pulling, lever, onButton, children }: {
  reels: [ReelSpin, ReelSpin, ReelSpin]; pulling?: boolean; lever?: ReactNode; onButton?: () => void; children?: ReactNode;
}) {
  return (
    <div className="tc-machine">
      <img className="tc-body" src={`${ART}/badan.webp`} alt="" aria-hidden="true" decoding="async" />
      <span className="tc-bulbs" aria-hidden="true">
        {BULBS.map(([x, y], i) => <i key={i} style={{ left: `${x}%`, top: `${y}%`, ["--i" as string]: i } as CSSProperties} />)}
      </span>
      <span className="tc-window" role="img" aria-label={reels.map((r) => r.value).join(" ")}>
        {reels.map((r, i) => <Reel key={i} index={i} {...r} />)}
      </span>
      {BUTTONS.map((left, i) => (
        <button key={i} type="button" className="tc-button" style={{ left: `${left}%` }} tabIndex={-1} aria-hidden="true"
          onClick={(e) => { e.stopPropagation(); const el = e.currentTarget; el.classList.remove("tc-press"); void el.offsetWidth; el.classList.add("tc-press"); onButton?.(); }}>
          <img src={`${ART}/tombol.webp`} alt="" />
        </button>
      ))}
      <span className={`tc-arm ${pulling ? "tc-pull" : ""}`} aria-hidden="true">
        <img className="tc-rod" src={`${ART}/batang.webp`} alt="" />
        <img className="tc-ball" src={`${ART}/bola.webp`} alt="" />
      </span>
      <img className="tc-base" src={`${ART}/dudukan.webp`} alt="" aria-hidden="true" />
      {lever}
      {children}
    </div>
  );
}

export function Confetti() {
  return (
    <span className="tc-confetti" aria-hidden="true">
      {Array.from({ length: 26 }, (_, i) => (
        <i key={i} style={{ ["--x" as string]: `${((i * 37) % 100) - 50}vw`, ["--y" as string]: `${-20 - ((i * 53) % 50)}vh`, ["--r" as string]: `${(i * 71) % 360}deg`, ["--t" as string]: `${(i % 7) * 0.04}s` }} />
      ))}
    </span>
  );
}
