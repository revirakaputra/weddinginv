// Gambar desain: thumbnail dari penjual bila ada, selain itu gambar bawaan dari aset template-nya.
import type { Design } from "@/lib/catalog";
import { DESIGN_PALETTES } from "@/lib/designStyle";

export default function DesignArt({ design, className = "", eager = false }: { design: Pick<Design, "theme" | "thumbnail" | "name" | "style">; className?: string; eager?: boolean }) {
  if (design.thumbnail) {
    return <img src={design.thumbnail} alt="" loading={eager ? "eager" : "lazy"} decoding="async" className={`h-full w-full object-cover ${className}`} />;
  }
  if (design.theme === "taman-pegunungan") {
    return (
      <div aria-hidden className={`@container relative grid h-full w-full place-items-center overflow-hidden bg-[#e1d5ba] ${className}`}>
        <img src="/themes/taman-pegunungan/pegunungan.webp" alt="" loading={eager ? "eager" : "lazy"} decoding="async"
          className="absolute inset-0 h-full w-full object-cover object-[center_65%]" />
        <img src="/themes/taman-pegunungan/bunga.webp" alt="" loading={eager ? "eager" : "lazy"} decoding="async"
          className="absolute inset-x-0 bottom-0 w-full" />
        <span className="relative mb-[20%] px-2 text-center font-serif text-[12cqw] italic leading-none text-[#652f3c]">{design.name}</span>
      </div>
    );
  }
  if (design.theme === "tirai-beludru") {
    return (
      <div aria-hidden className={`@container relative grid h-full w-full place-items-center overflow-hidden bg-[#260a13] ${className}`}>
        <img src="/themes/tirai-beludru/curtain.webp" alt="" loading={eager ? "eager" : "lazy"} decoding="async" className="absolute inset-0 h-full w-full object-cover" />
        <span className="relative bg-[#240912]/65 px-2 py-1 text-center font-serif text-[10cqw] italic leading-none text-[#fff2d9]">{design.name}</span>
      </div>
    );
  }
  if (design.theme === "burgundy") {
    return (
      <div aria-hidden className={`relative flex h-full w-full items-center justify-center overflow-hidden bg-[#3a0d16] ${className}`}>
        <img src="/themes/burgundy/latar-burgundy.webp" alt="" loading={eager ? "eager" : "lazy"} decoding="async" className="absolute inset-0 h-full w-full object-cover" />
        <img src="/themes/burgundy/pintu-mahoni.webp" alt="" loading={eager ? "eager" : "lazy"} decoding="async" className="relative h-[78%] w-auto border border-[#b28a5e]/70 object-contain drop-shadow-2xl" />
      </div>
    );
  }
  if (design.style) {
    const { paper, soft, accent, ink } = DESIGN_PALETTES[design.style.palette];
    const fontFamily = { serif: "Cormorant Garamond", sans: "Plus Jakarta Sans", script: "Great Vibes" }[design.style.font];
    return (
      <div aria-hidden className={`@container flex h-full w-full items-center justify-center p-[8%] text-center ${className}`}
        style={{ background: `radial-gradient(ellipse at top, ${soft}, ${paper})`, color: ink }}>
        <div className={`flex h-full w-full flex-col items-center justify-center gap-[3cqw] border px-1 ${design.style.layout === "arch" ? "rounded-t-full" : "rounded-md"}`}
          style={{ borderColor: accent }}>
          <span className="text-[4cqw] uppercase tracking-[0.2em]">The wedding of</span>
          <span className="text-[12cqw] leading-none" style={{ fontFamily }}>Rani &amp; Arga</span>
          <span className="h-px w-[24cqw]" style={{ background: accent }} />
        </div>
      </div>
    );
  }
  return (
    <div aria-hidden className={`@container flex h-full w-full flex-col items-center justify-center gap-[3cqw] bg-[radial-gradient(ellipse_at_30%_10%,#fff,transparent_60%),linear-gradient(160deg,#fdfaf3,#efe4cc)] text-center ${className}`}>
      <span className="whitespace-nowrap text-[5cqw] uppercase tracking-[0.3em] text-gold-700">The wedding of</span>
      <span className="whitespace-nowrap font-serif text-[15cqw] italic leading-none text-olive-800">Rani <span className="text-gold-500">&amp;</span> Arga</span>
      <span className="h-px w-[30cqw] bg-gold-400" />
    </div>
  );
}
