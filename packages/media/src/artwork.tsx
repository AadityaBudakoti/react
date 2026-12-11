/** Artwork image with a fallback, and the artwork's dominant colour for tinted backgrounds. */
import { useEffect, useState, type CSSProperties } from "react";
import { cx } from "@aadi-ui/react";
import { MediaIcon } from "./icons";

type RGB = [number, number, number];

const lin = (c: number) => {
  const x = c / 255;
  return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
};
const lum = ([r, g, b]: RGB) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);

function parseColor(c: string): RGB | null {
  const hex = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(c.trim());
  if (hex) {
    let h = hex[1]!;
    if (h.length === 3) h = h.split("").map((x) => x + x).join("");
    const n = parseInt(h, 16);
    return [n >> 16, (n >> 8) & 255, n & 255];
  }
  const rgb = /^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/i.exec(c.trim());
  return rgb ? [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])] : null;
}

/**
 * Darkens a colour until white text reaches 4.5:1 even at 72% opacity (secondary text):
 * the background luminance ends at or below 0.08.
 */
export function deepen(color: string, maxLum = 0.08): string {
  let c = parseColor(color) ?? [40, 40, 48];
  for (let i = 0; i < 40 && lum(c) > maxLum; i++) c = c.map((v) => v * 0.92) as RGB;
  return `rgb(${c.map(Math.round).join(" ")})`;
}

const cache = new Map<string, string | null>();

/** Picks the most common saturated colour in an image (24×24 sample, 4-bit buckets). */
function dominant(img: HTMLImageElement): string | null {
  const n = 24;
  const cv = document.createElement("canvas");
  cv.width = n;
  cv.height = n;
  const ctx = cv.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(img, 0, 0, n, n);
  const data = ctx.getImageData(0, 0, n, n).data; // throws when the image is cross-origin without CORS
  const buckets = new Map<number, { w: number; r: number; g: number; b: number }>();
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i]!, g = data[i + 1]!, b = data[i + 2]!, a = data[i + 3]!;
    if (a < 128) continue;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    const sat = max ? (max - min) / max : 0;
    const light = max / 255;
    // Prefer colourful mid-tones; near-black and near-white count a little.
    const w = 0.15 + sat * 1.5 * (light > 0.12 && light < 0.97 ? 1 : 0.2);
    const k = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
    const e = buckets.get(k) ?? { w: 0, r: 0, g: 0, b: 0 };
    e.w += w;
    e.r += r * w;
    e.g += g * w;
    e.b += b * w;
    buckets.set(k, e);
  }
  let best: { w: number; r: number; g: number; b: number } | null = null;
  for (const e of buckets.values()) if (!best || e.w > best.w) best = e;
  if (!best || !best.w) return null;
  return `rgb(${Math.round(best.r / best.w)} ${Math.round(best.g / best.w)} ${Math.round(best.b / best.w)})`;
}

/** Result of `useArtworkColor`. */
export interface ArtworkColor {
  /** The artwork's dominant colour (or the fallback). */
  color: string;
  /** A dark version of it that white text reads on at 4.5:1. */
  deep: string;
  /** True once the image was sampled (false while loading, on the server, or when it failed). */
  sampled: boolean;
}

/**
 * Dominant colour of an artwork image, sampled on a small canvas in the browser. Falls back to
 * `fallback` on the server, while loading, and when the image fails or is cross-origin
 * without CORS headers (the canvas would be tainted).
 */
export function useArtworkColor(src: string | undefined, fallback = "#3a3a4a"): ArtworkColor {
  const [c, setC] = useState<string | null>(() => (src ? cache.get(src) ?? null : null));
  useEffect(() => {
    if (!src) return setC(null);
    if (cache.has(src)) return setC(cache.get(src) ?? null);
    let live = true;
    const img = new Image();
    if (!/^(data|blob):/.test(src)) img.crossOrigin = "anonymous";
    img.decoding = "async";
    img.onload = () => {
      let v: string | null = null;
      try {
        v = dominant(img);
      } catch {
        v = null;
      }
      cache.set(src, v);
      if (live) setC(v);
    };
    img.onerror = () => {
      cache.set(src, null);
      if (live) setC(null);
    };
    img.src = src;
    return () => {
      live = false;
    };
  }, [src]);
  const color = c ?? fallback;
  return { color, deep: deepen(color), sampled: !!c };
}

/** Props for `Artwork`. */
export interface ArtworkProps {
  /** Image URL. Missing or broken shows a soft gradient with a note. */
  src?: string;
  /** Alt text. Leave empty (default) when a title next to it already names the item. */
  alt?: string;
  /** Edge length in px (square). Omit to fill the parent's width. */
  size?: number;
  /** Corner radius token step. Default "sm". */
  radius?: "xs" | "sm" | "md" | "lg";
  /** Extra class on the root element. */
  className?: string;
  /** Inline style on the root (for positioning). */
  style?: CSSProperties;
}

/** Square artwork with a fixed aspect ratio, lazy loading and a fallback when missing. */
export function Artwork({ src, alt = "", size, radius = "sm", className, style }: ArtworkProps) {
  const [broken, setBroken] = useState(false);
  useEffect(() => setBroken(false), [src]);
  return (
    <span className={cx("lkm-art", className)} data-radius={radius} style={{ ...(size ? { width: size, height: size } : null), ...style }}>
      {src && !broken ? (
        <img src={src} alt={alt} loading="lazy" decoding="async" draggable={false} onError={() => setBroken(true)} />
      ) : (
        <span className="lkm-art__empty" role={alt ? "img" : undefined} aria-label={alt || undefined}>
          <MediaIcon name="note" size={size ? Math.max(14, Math.round(size * 0.36)) : 32} />
        </span>
      )}
    </span>
  );
}
