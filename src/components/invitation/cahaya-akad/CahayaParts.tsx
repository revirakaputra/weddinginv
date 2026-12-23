// Bagian gambar tema Cahaya Akad: pintu gading berlengkung, pola bintang tipis, ranting zaitun, bingkai inisial.
// Tanpa emas: hanya putih gading, krem pasir, dan hijau zaitun.

/** QS. Ar-Rum: 21. Teks Utsmani dari The Noble Qur'an Encyclopedia (quranenc.com), sama huruf per huruf dengan
 *  sumber kedua; terjemahan Indonesia Kementerian Agama RI, terjemahan Inggris Saheeh International. Jangan diubah. */
export const VERSE_AR = [
  "وَمِنۡ ءَايَٰتِهِۦٓ أَنۡ خَلَقَ لَكُم مِّنۡ أَنفُسِكُمۡ أَزۡوَٰجٗا",
  "لِّتَسۡكُنُوٓاْ إِلَيۡهَا وَجَعَلَ بَيۡنَكُم مَّوَدَّةٗ وَرَحۡمَةًۚ",
  "إِنَّ فِي ذَٰلِكَ لَأٓيَٰتٖ لِّقَوۡمٖ يَتَفَكَّرُونَ",
] as const;
export const VERSE_TR = {
  id: [
    "Dan di antara tanda-tanda (kebesaran)-Nya ialah Dia menciptakan pasangan-pasangan untukmu dari jenismu sendiri,",
    "agar kamu cenderung dan merasa tenteram kepadanya, dan Dia menjadikan diantaramu rasa kasih dan sayang.",
    "Sungguh, pada yang demikian itu benar-benar terdapat tanda-tanda (kebesaran Allah) bagi kaum yang berpikir",
  ],
  en: [
    "And of His signs is that He created for you from yourselves mates",
    "that you may find tranquillity in them; and He placed between you affection and mercy.",
    "Indeed in that are signs for a people who give thought",
  ],
} as const;
export const BISMILLAH = "بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ";
/** Doa untuk pengantin (HR. Abu Dawud). */
export const DOA = "بَارَكَ اللهُ لَكَ وَبَارَكَ عَلَيْكَ وَجَمَعَ بَيْنَكُمَا فِي خَيْرٍ";

export const initial = (s: string) => [...s.trim()][0]?.toUpperCase() ?? "";

/** Satu pola geometris: bintang delapan sudut dengan lingkaran tipis (dipakai lewat <use href="#ca-star">). */
export function CahayaDefs() {
  return (
    <svg width="0" height="0" className="ca-defs" aria-hidden="true">
      <defs>
        <g id="ca-star" fill="none">
          <rect x="-30" y="-30" width="60" height="60" />
          <rect x="-30" y="-30" width="60" height="60" transform="rotate(45)" />
          <circle r="20" />
          <circle r="47" />
          <circle r="6" />
        </g>
        <g id="ca-branch" fill="currentColor">
          <path d="M390 10 C 300 70, 220 120, 120 250 C 90 290, 60 330, 20 390" fill="none" stroke="currentColor" strokeWidth="5" />
          <ellipse cx="350" cy="40" rx="34" ry="9" transform="rotate(-20 350 40)" /><ellipse cx="330" cy="70" rx="36" ry="9" transform="rotate(35 330 70)" />
          <ellipse cx="290" cy="70" rx="38" ry="10" transform="rotate(-35 290 70)" /><ellipse cx="270" cy="110" rx="36" ry="9" transform="rotate(30 270 110)" />
          <ellipse cx="230" cy="110" rx="38" ry="10" transform="rotate(-45 230 110)" /><ellipse cx="210" cy="155" rx="36" ry="9" transform="rotate(25 210 155)" />
          <ellipse cx="170" cy="160" rx="38" ry="10" transform="rotate(-50 170 160)" /><ellipse cx="150" cy="210" rx="36" ry="9" transform="rotate(20 150 210)" />
          <ellipse cx="115" cy="215" rx="36" ry="9" transform="rotate(-55 115 215)" /><ellipse cx="95" cy="265" rx="34" ry="9" transform="rotate(15 95 265)" />
          <ellipse cx="62" cy="285" rx="34" ry="9" transform="rotate(-60 62 285)" /><ellipse cx="55" cy="330" rx="30" ry="8" transform="rotate(10 55 330)" />
        </g>
      </defs>
    </svg>
  );
}

/** Bayangan ranting zaitun yang bergoyang pelan, seperti dari jendela. */
export function LeafShadows() {
  return (
    <>
      <svg className="ca-leaves ca-l1" viewBox="0 0 400 400" aria-hidden="true"><use href="#ca-branch" /></svg>
      <svg className="ca-leaves ca-l2" viewBox="0 0 400 400" aria-hidden="true"><use href="#ca-branch" /></svg>
    </>
  );
}

function Rose({ w = 1.4 }: { w?: number }) {
  return (
    <svg className="ca-rose" viewBox="-60 -60 120 120" aria-hidden="true">
      <use href="#ca-star" stroke="rgba(255,255,255,.95)" strokeWidth={w} transform="translate(-.7 -.7)" />
      <use href="#ca-star" stroke="rgba(150,134,108,.32)" strokeWidth={w - 0.3} transform="translate(.7 .7)" />
    </svg>
  );
}

/** Pintu gading dua daun dengan kusen lengkung. Daun pintu berayun ke dalam (3D) atau bergeser (2D). */
export function Door({ small = false }: { small?: boolean }) {
  return (
    <>
      <div className="ca-frame" />
      <div className="ca-opening"><div className="ca-light" /></div>
      <div className="ca-doors">
        <div className="ca-leaf ca-left"><div className="ca-panel" /><Rose w={small ? 1.6 : 1.4} /><span className="ca-handle" /></div>
        <div className="ca-leaf ca-right"><div className="ca-panel" /><Rose w={small ? 1.6 : 1.4} /><span className="ca-handle" /></div>
        <div className="ca-seam" />
      </div>
    </>
  );
}

/** Bingkai inisial: dua ranting zaitun tumbuh melingkar, daun dan bunga kecil muncul bergantian. */
export function Wreath({ a, b }: { a: string; b: string }) {
  const leaves: { x: number; y: number; r: number; o: number }[] = [];
  // Dua lengkung lingkaran (pusat 100,100; jari-jari 86) dari bawah ke atas, kiri dan kanan.
  for (const side of [-1, 1]) {
    for (let k = 1; k <= 7; k++) {
      const deg = 90 + side * k * 17; // 90° = bawah, berjalan naik ke tiap sisi
      const rad = (deg * Math.PI) / 180;
      const x = 100 + 86 * Math.cos(rad), y = 100 + 86 * Math.sin(rad);
      const tangent = deg + side * 90; // arah ranting
      for (const s of [-1, 1]) {
        if (k > 5 && s === 1) continue;
        leaves.push({ x, y, r: tangent + s * 48, o: s > 0 ? 0.75 : 0.95 });
      }
    }
  }
  const blooms = [[14, 100], [186, 100], [100, 186], [39, 39], [161, 39]];
  return (
    <div className="ca-wreath" aria-hidden="true">
      <svg viewBox="0 0 200 200">
        <path className="ca-stem" pathLength={1} d="M100 186 A 86 86 0 0 1 32 47" />
        <path className="ca-stem" pathLength={1} d="M100 186 A 86 86 0 0 0 168 47" />
        {leaves.map((l, i) => (
          <g key={i} transform={`rotate(${l.r.toFixed(1)} ${l.x.toFixed(1)} ${l.y.toFixed(1)})`}>
            <ellipse className="ca-leaf-s" cx={(l.x + 7).toFixed(1)} cy={l.y.toFixed(1)} rx="7.5" ry="2.6" style={{ ["--i" as string]: i, opacity: l.o }} />
          </g>
        ))}
        {blooms.map(([cx, cy], n) => (
          <g key={n} className="ca-bloom" style={{ ["--i" as string]: n }}>
            {[0, 72, 144, 216, 288].map((r) => (
              <ellipse key={r} cx={cx} cy={cy - 4} rx="2.6" ry="4.2" fill="#fbf7ef" stroke="#c9bb9f" strokeWidth=".6" transform={`rotate(${r} ${cx} ${cy})`} />
            ))}
            <circle cx={cx} cy={cy} r="1.8" fill="#8a9477" />
          </g>
        ))}
      </svg>
      <div className="ca-initials">{initial(a)}{b && <><span>&amp;</span>{initial(b)}</>}</div>
    </div>
  );
}
