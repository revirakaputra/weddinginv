// Nama pasangan. Nama panjang ditaruh di baris sendiri-sendiri agar tidak terpotong di tengah kata.
export function Coupled({ a, b }: { a: string; b: string }) {
  if (!b) return <>{a}</>;
  if (a.length + b.length <= 13) return <>{a}<span className="sk-amp">&amp;</span>{b}</>;
  return <><span className="sk-n">{a}</span><span className="sk-amp sk-amp-line">&amp;</span><span className="sk-n">{b}</span></>;
}
export const isLong = (a: string, b: string) => a.length + b.length > 13;

// Bagian kecil Sinema Kita: hiasan ranting bunga putih (gambar sendiri) dan teks Ar-Rum 21.
export function Sprig() {
  return (
    <svg className="sk-sprig" viewBox="0 0 88 30" aria-hidden="true">
      <path d="M4 22c14-2 26-6 40-6s26 4 40 6" fill="none" stroke="currentColor" strokeWidth=".9" strokeLinecap="round" opacity=".7" />
      <path d="M22 19c-2-4-1-8 2-10M66 19c2-4 1-8-2-10M33 17c1-3 4-5 7-5M55 17c-1-3-4-5-7-5" fill="none" stroke="currentColor" strokeWidth=".8" strokeLinecap="round" opacity=".6" />
      <ellipse cx="15" cy="17" rx="4.2" ry="1.8" transform="rotate(-28 15 17)" fill="currentColor" opacity=".55" />
      <ellipse cx="73" cy="17" rx="4.2" ry="1.8" transform="rotate(28 73 17)" fill="currentColor" opacity=".55" />
      <g fill="currentColor">
        {[[44, 12, 1], [24, 9, 0.7], [64, 9, 0.7]].map(([x, y, s]) => (
          <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
            <circle r="2.2" cy="-3.6" /><circle r="2.2" cx="3.4" cy="-1.1" /><circle r="2.2" cx="2.1" cy="2.9" /><circle r="2.2" cx="-2.1" cy="2.9" /><circle r="2.2" cx="-3.4" cy="-1.1" />
          </g>
        ))}
      </g>
    </svg>
  );
}

// Terjemahan Kemenag (id) dan Saheeh International (en) untuk QS. Ar-Rum: 21, dari paket quran-json.
export const AR_RUM_21 = {
  id: "Dan di antara tanda-tanda (kebesaran)-Nya ialah Dia menciptakan pasangan-pasangan untukmu dari jenismu sendiri, agar kamu cenderung dan merasa tenteram kepadanya, dan Dia menjadikan diantaramu rasa kasih dan sayang.",
  en: "And of His signs is that He created for you from yourselves mates that you may find tranquillity in them; and He placed between you affection and mercy.",
} as const;
