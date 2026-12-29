import type { WardArea, WardShape } from "./types";

/** Devanagari, Bengali, Gujarati, Tamil… digits to 0–9. */
export const latinDigits = (v: string) => v.replace(/\p{Nd}/gu, (c) => {
  const code = c.codePointAt(0)!;
  if (code < 128) return c;
  // Every Unicode digit block starts at a multiple of 16, at 0 or at 6 past it.
  let z = code;
  while (code - z < 9 && /\p{Nd}/u.test(String.fromCodePoint(z - 1))) z--;
  return String(code - z);
});

/** Ten-digit Indian mobile from however it was typed ("+91 98…", "098…", Devanagari digits), or null. */
export function indianMobile(v: string): string | null {
  let d = latinDigits(v).replace(/[^\d]/g, "");
  if (d.length > 10) d = d.replace(/^0+/, "");
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
  if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  return /^[6-9]\d{9}$/.test(d) ? d : null;
}

const D = [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9], [1, 2, 3, 4, 0, 6, 7, 8, 9, 5], [2, 3, 4, 0, 1, 7, 8, 9, 5, 6], [3, 4, 0, 1, 2, 8, 9, 5, 6, 7], [4, 0, 1, 2, 3, 9, 5, 6, 7, 8], [5, 9, 8, 7, 6, 0, 4, 3, 2, 1], [6, 5, 9, 8, 7, 1, 0, 4, 3, 2], [7, 6, 5, 9, 8, 2, 1, 0, 4, 3], [8, 7, 6, 5, 9, 3, 2, 1, 0, 4], [9, 8, 7, 6, 5, 4, 3, 2, 1, 0]];
const P = [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9], [1, 5, 7, 6, 2, 8, 3, 0, 9, 4], [5, 8, 0, 3, 7, 9, 6, 1, 4, 2], [8, 9, 1, 6, 0, 4, 3, 5, 2, 7], [9, 4, 5, 3, 1, 2, 6, 8, 7, 0], [4, 2, 8, 6, 5, 7, 3, 9, 0, 1], [2, 7, 9, 3, 8, 0, 6, 4, 1, 5], [7, 0, 4, 6, 9, 1, 3, 2, 5, 8]];
const verhoeff = (n: string) => [...n].reverse().reduce((c, x, i) => D[c]![P[i % 8]![+x]!]!, 0) === 0;
const LONG = /(?<!\p{Nd})\p{Nd}{4}([\s-]?)\p{Nd}{4}\1\p{Nd}{4}(?!\p{Nd})/gu;

/** Aadhaar-like numbers in a text: 12 digits, not starting with 0 or 1, with a right check digit. */
export function findAadhaar(text: string): string[] {
  return (text.match(LONG) ?? []).filter((m) => { const d = latinDigits(m).replace(/\D/g, ""); return /^[2-9]/.test(d) && verhoeff(d); });
}

export const polygons = (s: WardShape) => (s.type === "Polygon" ? [s.coordinates] : s.coordinates);
/** Is the point inside the shape (holes count as outside)? */
export function inShape(s: WardShape, lng: number, lat: number): boolean {
  return polygons(s).some((rings) => {
    let inside = false;
    for (const r of rings)
      for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
        const [xi = 0, yi = 0] = r[i]!, [xj = 0, yj = 0] = r[j]!;
        if (yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
      }
    return inside;
  });
}
/** The ward a point falls in, or null when it's outside all of them. */
export const findWard = (wards: WardArea[], lng: number, lat: number) => wards.find((w) => inShape(w.shape, lng, lat)) ?? null;

/** "tel:" address for a number as printed ("0135 265 0000", "+91-135…", "112"). */
export const telHref = (n: string) => `tel:${latinDigits(n).replace(/(?!^\+)[^\d]/g, "")}`;

export const uid = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`);

/** Copies text; false when the browser refuses. */
export async function copyText(v: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(v); return true; } catch { return false; }
}
