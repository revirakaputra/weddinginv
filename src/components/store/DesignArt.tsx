// Gambar desain: thumbnail dari penjual bila ada, selain itu gambar bawaan dari aset template-nya.
import type { Design } from "@/lib/catalog";

export default function DesignArt({ design, className = "", eager = false }: { design: Pick<Design, "theme" | "thumbnail" | "name">; className?: string; eager?: boolean }) {
  if (design.thumbnail) {
    return <img src={design.thumbnail} alt="" loading={eager ? "eager" : "lazy"} decoding="async" className={`h-full w-full object-cover ${className}`} />;
  }
  if (design.theme === "tirai-beludru") {
    return (
      <div className={`@container relative grid h-full w-full place-items-center overflow-hidden bg-[#260a13] ${className}`}>
        <img src="/themes/tirai-beludru/curtain.webp" alt="" loading={eager ? "eager" : "lazy"} decoding="async" className="absolute inset-0 h-full w-full object-cover" />
        <span className="relative bg-[#240912]/65 px-2 py-1 text-center font-serif text-[10cqw] italic leading-none text-[#fff2d9]">{design.name}</span>
      </div>
    );
  }
  if (design.theme === "burgundy") {
    return (
      <div className={`relative flex h-full w-full items-center justify-center overflow-hidden bg-[#3a0d16] ${className}`}>
        <img src="/themes/burgundy/backdrop.webp" alt="" loading={eager ? "eager" : "lazy"} decoding="async" className="absolute inset-0 h-full w-full object-cover" />
        <img src="/themes/burgundy/frame.webp" alt="" loading={eager ? "eager" : "lazy"} decoding="async" className="relative h-[82%] w-auto drop-shadow-2xl" />
      </div>
    );
  }
  return (
    <div className={`@container flex h-full w-full flex-col items-center justify-center gap-[3cqw] bg-[radial-gradient(ellipse_at_30%_10%,#fff,transparent_60%),linear-gradient(160deg,#fdfaf3,#efe4cc)] text-center ${className}`}>
      <span className="whitespace-nowrap text-[5cqw] uppercase tracking-[0.3em] text-gold-600">The wedding of</span>
      <span className="whitespace-nowrap font-serif text-[15cqw] italic leading-none text-olive-800">Rani <span className="text-gold-500">&amp;</span> Arga</span>
      <span className="h-px w-[30cqw] bg-gold-400" />
    </div>
  );
}
