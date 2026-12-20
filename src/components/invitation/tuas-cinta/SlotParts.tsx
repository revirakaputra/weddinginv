// Mesin tuas (slot) orisinal untuk tema Tuas Cinta: digambar dengan CSS, tanpa merek.
import type { CSSProperties, ReactNode } from "react";

const FILL = ["♡", "✦", "♣", "7", "☆", "♢", "✿", "♤"];

export type ReelSpin = { target: string; spin: number; delay: number };

// Satu gulungan: deretan simbol yang digulir ke bawah dan berhenti di simbol tujuan.
export function Reel({ target, spin, delay }: ReelSpin) {
  const n = spin === 0 ? 0 : 14 + Math.round(delay * 4);
  const items = spin === 0
    ? [target]
    : [...Array.from({ length: n }, (_, i) => FILL[(i * 5 + spin * 3 + Math.round(delay * 10)) % FILL.length]), target];
  return (
    <span className="tc-reel">
      <span key={spin} className={`tc-col ${spin ? "tc-spinning" : ""}`} style={{ ["--n" as string]: n, ["--d" as string]: `${1.1 + delay}s` } as CSSProperties}>
        {items.map((s, i) => <span key={i} className={`tc-sym ${s.length > 2 ? "tc-sym-sm" : ""}`}>{s}</span>)}
      </span>
    </span>
  );
}

export function Machine({ names, reels, pulling, lever, children }: {
  names: string; reels: [ReelSpin, ReelSpin, ReelSpin]; pulling?: boolean; lever?: ReactNode; children?: ReactNode;
}) {
  return (
    <div className="tc-machine">
      <div className="tc-crown" aria-hidden="true">
        <span className="tc-bulbs" />
        <span className="tc-plate"><span className="tc-plate-names">{names}</span></span>
      </div>
      <div className="tc-cabinet">
        <div className="tc-window" role="img" aria-label={reels.map((r) => r.target).join(" ")}>
          {reels.map((r, i) => <Reel key={i} {...r} />)}
        </div>
        <div className="tc-deck" aria-hidden="true"><i /><i /><i /></div>
        <div className="tc-tray" aria-hidden="true"><span /></div>
      </div>
      <div className={`tc-lever ${pulling ? "tc-pull" : ""}`}>{lever}</div>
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
