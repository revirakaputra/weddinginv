// Bagian tema Kamera Instan: kamera instan orisinal (digambar dengan CSS) dan satu cetakan foto besar.
import type { CSSProperties, ReactNode } from "react";

const initial = (s: string) => [...s.trim()][0]?.toUpperCase() ?? "";

export function Camera({ a, b, children }: { a: string; b: string; children?: ReactNode }) {
  return (
    <div className="ki-stage">
      <div className="ki-body" aria-hidden="true">
        <span className="ki-flash"><i /></span>
        <span className="ki-lens"><i /></span>
        <span className="ki-finder"><i /></span>
        <span className="ki-shutter" />
        <span className="ki-plate">{initial(a)}{b && <> &amp; {initial(b)}</>}</span>
      </div>
      <div className="ki-base" aria-hidden="true"><span className="ki-slot" /></div>
      <div className="ki-out">{children}</div>
    </div>
  );
}

export function Print({ photo, focusX = 50, focusY = 35, a, b, date, alt, state, className = "", style }: {
  photo?: string | null; focusX?: number; focusY?: number; a: string; b: string; date?: string | null; alt?: string;
  /** "blank" = film belum jadi (sampul), "develop" = foto muncul perlahan, "done" = langsung jadi. */
  state: "blank" | "develop" | "done"; className?: string; style?: CSSProperties;
}) {
  const show = state !== "blank";
  return (
    <div className={`ki-print ki-${state} ${className}`} style={style}>
      <div className="ki-photo" role={photo && show ? "img" : undefined} aria-label={photo && show ? alt : undefined}>
        {show && (photo
          ? <img src={photo} alt="" decoding="async" style={{ objectPosition: `${focusX}% ${focusY}%` }} />
          : <span className="ki-mono" aria-hidden="true">{initial(a)}<i>&amp;</i>{initial(b)}</span>)}
      </div>
      <p className="ki-cap">
        <span className="ki-cap-names">{a}{b && <> &amp; {b}</>}</span>
        {date && <span className="ki-cap-date">{date}</span>}
      </p>
    </div>
  );
}
