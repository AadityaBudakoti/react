/** Fonts most people have, grouped like a font menu. Apps pass their own list. */
export const defaultFonts = [
  "Helvetica Neue", "Helvetica", "Arial", "Avenir Next", "Futura", "Gill Sans", "Inter", "Roboto", "Segoe UI", "Verdana", "Trebuchet MS",
  "Georgia", "Times New Roman", "Baskerville", "Palatino", "Garamond", "Charter", "New York",
  "Courier New", "Menlo", "Monaco", "SF Mono", "Consolas",
  "Noto Sans Devanagari", "Kohinoor Devanagari", "Mangal",
];

const cache = new Map<string, boolean>();

/**
 * True if the font renders on this device. Compares rendered widths against generic
 * fallbacks (document.fonts.check() reports true for fonts it simply doesn't know).
 */
export function isFontAvailable(family: string): boolean {
  if (typeof document === "undefined") return true;
  if (cache.has(family)) return cache.get(family)!;
  const ctx = document.createElement("canvas").getContext("2d");
  if (!ctx) return true;
  const sample = "mmmmmmmmmmlliWWQ@#₹अ";
  const width = (font: string) => {
    ctx.font = `72px ${font}`;
    return ctx.measureText(sample).width;
  };
  const quoted = `"${family.replace(/"/g, '\\"')}"`;
  const ok = ["monospace", "serif", "sans-serif"].some((g) => width(`${quoted}, ${g}`) !== width(g));
  cache.set(family, ok);
  return ok;
}

/** CSS font-family value with a safe fallback. */
export const fontStack = (family: string) => `"${family.replace(/"/g, '\\"')}", system-ui, sans-serif`;
