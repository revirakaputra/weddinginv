// Ornamen SVG orisinal (dibuat untuk proyek ini): melati, daun zaitun, batik kawung, garis emas.
import type { CSSProperties } from "react";

const GOLD = "#b08a45";

export function Jasmine({ size = 28, style, className }: { size?: number; style?: CSSProperties; className?: string }) {
  const petals = [0, 72, 144, 216, 288];
  return (
    <svg width={size} height={size} viewBox="-20 -20 40 40" style={style} className={className} aria-hidden>
      {petals.map((r) => (
        <path
          key={r}
          d="M0 -2 C 6 -8, 6 -16, 0 -18 C -6 -16, -6 -8, 0 -2 Z"
          transform={`rotate(${r})`}
          fill="#fffdf6"
          stroke="#d9cfb6"
          strokeWidth="0.8"
        />
      ))}
      <circle r="2.8" fill="#e9d27a" stroke="#c7a748" strokeWidth="0.6" />
    </svg>
  );
}

export function Bud({ x, y, r = 0 }: { x: number; y: number; r?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r})`}>
      <path d="M0 0 C 3 -4, 3 -10, 0 -13 C -3 -10, -3 -4, 0 0 Z" fill="#fffdf6" stroke="#d9cfb6" strokeWidth="0.7" />
      <path d="M0 0 L0 6" stroke="#6f7a45" strokeWidth="1" />
    </g>
  );
}

function Leaf({ x, y, r, s = 1, tone = 0 }: { x: number; y: number; r: number; s?: number; tone?: number }) {
  const fills = ["#6f7a45", "#8d9660", "#59633a"];
  return (
    <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
      <path d="M0 0 C 6 -6, 18 -6, 26 0 C 18 6, 6 6, 0 0 Z" fill={fills[tone % 3]} opacity="0.92" />
      <path d="M1 0 L 24 0" stroke="#e6e9d3" strokeWidth="0.6" opacity="0.6" />
    </g>
  );
}

function JasmineAt({ x, y, s = 1, r = 0 }: { x: number; y: number; s?: number; r?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
      {[0, 72, 144, 216, 288].map((a) => (
        <path key={a} d="M0 -2 C 6 -8, 6 -16, 0 -18 C -6 -16, -6 -8, 0 -2 Z" transform={`rotate(${a})`} fill="#fffdf6" stroke="#d6caa9" strokeWidth="0.8" />
      ))}
      <circle r="2.8" fill="#e9d27a" stroke="#c7a748" strokeWidth="0.6" />
    </g>
  );
}

/** Rangkaian melati dan daun zaitun untuk sudut. */
export function FloralCluster({ className, style, flip = false }: { className?: string; style?: CSSProperties; flip?: boolean }) {
  return (
    <svg viewBox="0 0 220 160" className={className} style={{ ...style, transform: `${style?.transform ?? ""} ${flip ? "scaleX(-1)" : ""}` }} aria-hidden>
      <path d="M10 150 C 60 120, 110 95, 210 20" stroke="#59633a" strokeWidth="2" fill="none" />
      <path d="M60 124 C 80 130, 100 140, 130 142" stroke="#59633a" strokeWidth="1.4" fill="none" />
      <Leaf x={30} y={140} r={-40} s={1.1} />
      <Leaf x={52} y={126} r={-80} s={0.9} tone={1} />
      <Leaf x={70} y={118} r={10} s={1} tone={2} />
      <Leaf x={95} y={100} r={-60} s={1.05} />
      <Leaf x={118} y={86} r={20} s={0.85} tone={1} />
      <Leaf x={140} y={70} r={-70} s={1} tone={2} />
      <Leaf x={165} y={52} r={15} s={0.9} />
      <Leaf x={185} y={36} r={-50} s={0.8} tone={1} />
      <Leaf x={92} y={136} r={-10} s={0.8} tone={1} />
      <Leaf x={112} y={142} r={20} s={0.7} />
      <JasmineAt x={60} y={112} s={1.15} r={10} />
      <JasmineAt x={88} y={126} s={0.85} r={40} />
      <JasmineAt x={110} y={92} s={0.95} r={-20} />
      <JasmineAt x={150} y={66} s={0.75} r={15} />
      <JasmineAt x={132} y={140} s={0.6} />
      <Bud x={175} y={44} r={40} />
      <Bud x={128} y={78} r={-20} />
      <Bud x={40} y={126} r={-50} />
      <Bud x={196} y={28} r={60} />
    </svg>
  );
}

/** Motif batik kawung halus untuk sudut kartu. */
export function BatikCorner({ className, style }: { className?: string; style?: CSSProperties }) {
  const cells: [number, number][] = [];
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5 - i; j++) cells.push([i, j]);
  return (
    <svg viewBox="0 0 120 120" className={className} style={style} aria-hidden>
      <g stroke={GOLD} strokeWidth="0.8" fill="none" opacity="0.55">
        {cells.map(([i, j]) => {
          const cx = 12 + i * 24;
          const cy = 12 + j * 24;
          return (
            <g key={`${i}-${j}`} transform={`translate(${cx} ${cy})`}>
              <ellipse cx="0" cy="-6" rx="4" ry="6" />
              <ellipse cx="0" cy="6" rx="4" ry="6" />
              <ellipse cx="-6" cy="0" rx="6" ry="4" />
              <ellipse cx="6" cy="0" rx="6" ry="4" />
              <circle r="1.3" fill={GOLD} />
            </g>
          );
        })}
      </g>
      <path d="M2 2 H 118 M2 2 V 118" stroke={GOLD} strokeWidth="1.2" opacity="0.7" />
    </svg>
  );
}

/** Pemisah emas dengan melati di tengah. */
export function GoldDivider({ className }: { className?: string }) {
  return (
    <div className={`flex items-center justify-center gap-3 ${className ?? ""}`} aria-hidden>
      <span className="gold-rule w-16 sm:w-24" />
      <Jasmine size={22} />
      <span className="gold-rule w-16 sm:w-24" />
    </div>
  );
}

export function LockIcon({ size = 96 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 96 96" aria-hidden>
      <circle cx="48" cy="48" r="46" fill="#f3ead4" stroke={GOLD} strokeWidth="1.5" />
      <path d="M33 42 V33 a15 15 0 0 1 30 0 V42" fill="none" stroke="#6e5226" strokeWidth="5" strokeLinecap="round" />
      <rect x="26" y="42" width="44" height="32" rx="6" fill="#8f6d33" />
      <circle cx="48" cy="55" r="4.5" fill="#f8f1e2" />
      <rect x="46" y="57" width="4" height="9" rx="2" fill="#f8f1e2" />
    </svg>
  );
}
