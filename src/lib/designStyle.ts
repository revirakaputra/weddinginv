import type { CSSProperties } from "react";

export const DESIGN_PALETTES = {
  sage: { label: "Sage Garden", category: "floral", colors: "sage,cream", paper: "#f4f3e8", soft: "#d7dfc7", ink: "#2c4333", accent: "#556a38" },
  blue: { label: "Blue Porcelain", category: "classic", colors: "blue,white", paper: "#f1f6fb", soft: "#ccdcec", ink: "#20364f", accent: "#3d6182" },
  pink: { label: "Rosewater", category: "floral", colors: "pink,cream", paper: "#fff1ee", soft: "#f1cbc9", ink: "#5e303a", accent: "#8a4755" },
  brown: { label: "Terracotta", category: "rustic", colors: "brown,cream", paper: "#f9eee3", soft: "#e9c7ae", ink: "#502d25", accent: "#974d38" },
  purple: { label: "Lavender Dusk", category: "modern", colors: "purple,white", paper: "#f4f0fa", soft: "#ded0ee", ink: "#3e2a58", accent: "#6b4b8b" },
  navy: { label: "Midnight Navy", category: "luxury", colors: "navy,gold", paper: "#1d2b42", soft: "#354662", ink: "#f6ebd3", accent: "#e4c684" },
  burgundy: { label: "Velvet Rouge", category: "vintage", colors: "burgundy,gold", paper: "#43212d", soft: "#653346", ink: "#fff0d8", accent: "#e2b680" },
  cream: { label: "Ivory Linen", category: "minimalist", colors: "cream,gold", paper: "#fff8ea", soft: "#e9d8b7", ink: "#443527", accent: "#806137" },
} as const;

export const DESIGN_LAYOUTS = ["arch", "editorial", "centered"] as const;
export const DESIGN_FONTS = ["serif", "sans", "script"] as const;
export const DESIGN_MOTIONS = ["rise", "fade", "still"] as const;

export type DesignStyle = {
  palette: keyof typeof DESIGN_PALETTES;
  layout: (typeof DESIGN_LAYOUTS)[number];
  font: (typeof DESIGN_FONTS)[number];
  motion: (typeof DESIGN_MOTIONS)[number];
};

export function validateDesignStyle(value: unknown): DesignStyle | null {
  if (!value || typeof value !== "object") return null;
  const { palette, layout, font, motion } = value as DesignStyle;
  if (!Object.hasOwn(DESIGN_PALETTES, palette) || !DESIGN_LAYOUTS.includes(layout)
    || !DESIGN_FONTS.includes(font) || !DESIGN_MOTIONS.includes(motion)) return null;
  return { palette, layout, font, motion };
}

export function parseDesignStyle(raw: string | null | undefined) {
  if (!raw) return null;
  try {
    return validateDesignStyle(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function styleVariables(style: DesignStyle): CSSProperties {
  const palette = DESIGN_PALETTES[style.palette];
  return {
    "--design-paper": palette.paper,
    "--design-soft": palette.soft,
    "--design-ink": palette.ink,
    "--design-accent": palette.accent,
  } as CSSProperties;
}
