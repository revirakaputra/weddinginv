// Bagian tema Bilik Foto yang dipakai sampul dan isi undangan. Semua gambar digambar dengan CSS/SVG (orisinal).
import type { CSSProperties } from "react";

export const initial = (s: string) => [...s.trim()][0]?.toUpperCase() ?? "";

// "2028-10-08" -> "08 · 10 · 2028"
export function longDate(ymd: string | null) {
  const m = ymd?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${m[3]} · ${m[2]} · ${m[1]}` : null;
}
// "2028-10-08" -> "08.10.28"
export function shortDate(ymd: string | null) {
  const m = ymd?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${m[3]}.${m[2]}.${m[1].slice(2)}` : null;
}

// Empat bingkai dengan potongan berbeda dari foto yang sama, seperti empat jepretan bilik foto.
const SHOTS = [
  { s: 1, o: "50% 40%" },
  { s: 1.45, o: "22% 35%" },
  { s: 1.45, o: "78% 35%" },
  { s: 1.9, o: "50% 30%" },
];

export type StripProps = {
  photo?: string | null;
  focusX?: number;
  focusY?: number;
  a: string;
  b: string;
  date?: string | null;
  alt?: string;
  /** "blank" = kertas foto belum jadi (sampul), "develop" = foto muncul perlahan, "done" = langsung jadi. */
  state: "blank" | "develop" | "done";
  className?: string;
  style?: CSSProperties;
};

export function Strip({ photo, focusX = 50, focusY = 35, a, b, date, alt, state, className = "", style }: StripProps) {
  const marks = [initial(a), "&", initial(b), "♥"];
  return (
    <div className={`bf-strip bf-${state} ${className}`} style={style} role={photo && state !== "blank" ? "img" : undefined} aria-label={photo && state !== "blank" ? alt : undefined} aria-hidden={photo && state !== "blank" ? undefined : true}>
      <div className="bf-strip-in">
      {SHOTS.map((shot, i) => (
        <div key={i} className="bf-frame" style={{ ["--i" as string]: i }}>
          {state !== "blank" && (photo
            ? <img src={photo} alt="" decoding="async" style={{ transform: `scale(${shot.s})`, transformOrigin: shot.o, objectPosition: i === 0 ? `${focusX}% ${focusY}%` : undefined }} />
            : <span className="bf-mark">{marks[i]}</span>)}
        </div>
      ))}
      <p className="bf-strip-cap">{initial(a)}{b && <> &amp; {initial(b)}</>}{date && <> · {date}</>}</p>
      </div>
    </div>
  );
}

// Mesin bilik foto: panel logam, lensa, lampu kilat, dan celah tempat strip foto keluar.
export function Booth({ children, flash = false }: { children: React.ReactNode; flash?: boolean }) {
  return (
    <div className={`bf-booth ${flash ? "bf-booth-flash" : ""}`}>
      <div className="bf-head" aria-hidden="true">
        <span className="bf-lamp" />
        <span className="bf-lens" />
        <span className="bf-led" />
      </div>
      <div className="bf-bay">
        <span className="bf-slot" aria-hidden="true" />
        <div className="bf-feed">{children}</div>
      </div>
    </div>
  );
}

export function Vinyl({ a, b }: { a: string; b: string }) {
  const grooves = [44, 40, 36, 32, 28, 24];
  return (
    <svg className="bf-vinyl-disc" viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <radialGradient id="bf-vinyl-sheen" cx="35%" cy="30%" r="75%">
          <stop offset="0" stopColor="#3c3a3a" /><stop offset=".5" stopColor="#141313" /><stop offset="1" stopColor="#060606" />
        </radialGradient>
      </defs>
      <circle cx="50" cy="50" r="49" fill="url(#bf-vinyl-sheen)" />
      {grooves.map((r) => <circle key={r} cx="50" cy="50" r={r} fill="none" stroke="#2c2a2a" strokeWidth=".6" />)}
      <path d="M18 30 A38 38 0 0 1 44 13" stroke="#ffffff" strokeOpacity=".18" strokeWidth="3" fill="none" strokeLinecap="round" />
      <circle cx="50" cy="50" r="17" fill="#7a1222" />
      <circle cx="50" cy="50" r="17" fill="none" stroke="#a8323f" strokeWidth=".8" />
      <text x="50" y="54" textAnchor="middle" className="bf-vinyl-label">{a}{b && `&${b}`}</text>
      <circle cx="50" cy="50" r="1.6" fill="#0b0a0a" />
    </svg>
  );
}
