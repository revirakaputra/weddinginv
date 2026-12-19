// Tiga contoh kartu disebar seperti di meja percetakan; dipakai di hero bila penjual belum mengatur banner.
import type { Design } from "@/lib/catalog";
import DesignArt from "./DesignArt";

const SPREAD = [
  { fx: "-58%", fy: "6%", fr: "-9deg", z: 1 },
  { fx: "58%", fy: "8%", fr: "8deg", z: 2 },
  { fx: "0%", fy: "-2%", fr: "-1.5deg", z: 3 },
];

export default function HeroFan({ designs }: { designs: Pick<Design, "slug" | "theme" | "thumbnail" | "name" | "style">[] }) {
  const cards = designs.slice(0, 3);
  const spread = cards.length === 3 ? SPREAD : cards.length === 2 ? [SPREAD[0], { ...SPREAD[1], fx: "34%" }].map((s, k) => (k === 0 ? { ...s, fx: "-34%" } : s)) : [SPREAD[2]];
  return (
    <div aria-hidden className="sf-fan relative grid h-full w-full place-items-center">
      {cards.map((d, k) => (
        <div key={d.slug} className="sf-plate col-start-1 row-start-1 w-[46%] max-w-[15rem]"
          style={{ "--fx": spread[k].fx, "--fy": spread[k].fy, "--fr": spread[k].fr, zIndex: spread[k].z, animationDelay: `${0.15 + k * 0.08}s` } as React.CSSProperties}>
          <div className="aspect-[4/5] overflow-hidden bg-ivory-100"><DesignArt design={d} eager /></div>
        </div>
      ))}
    </div>
  );
}
