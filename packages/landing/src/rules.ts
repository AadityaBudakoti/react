export interface PriceTier {
  /** Last unit this price covers. null for "and everything above". */
  upTo: number | null;
  /** Price for each unit in this tier. */
  each: number;
}
export interface PriceLine { from: number; to: number; units: number; each: number; total: number }
/**
 * Price for a quantity. "graduated" charges each unit at its own tier's price;
 * "volume" charges every unit at the price of the tier the quantity falls in.
 * Worked out in paise (hundredths), so nothing is lost to rounding. null when the
 * quantity is beyond the last tier.
 */
export function priceFor(quantity: number, tiers: PriceTier[], mode: "graduated" | "volume" = "graduated"): { total: number; lines: PriceLine[] } | null {
  const q = Math.max(0, Math.floor(quantity) || 0), sorted = [...tiers].sort((a, b) => (a.upTo ?? Infinity) - (b.upTo ?? Infinity));
  if (!sorted.length || q > (sorted[sorted.length - 1]!.upTo ?? Infinity)) return null;
  const line = (from: number, to: number, each: number): PriceLine => ({ from, to, units: to - from + 1, each, total: (Math.round(each * 100) * (to - from + 1)) / 100 });
  if (q === 0) return { total: 0, lines: [] };
  let lines: PriceLine[] = [];
  if (mode === "volume") lines = [line(1, q, sorted.find((t) => q <= (t.upTo ?? Infinity))!.each)];
  else { let start = 1; for (const t of sorted) { if (start > q) break; const end = Math.min(q, t.upTo ?? Infinity); if (end >= start) lines.push(line(start, end, t.each)); start = end + 1; } }
  return { total: lines.reduce((a, l) => a + Math.round(l.total * 100), 0) / 100, lines };
}

const COMMON = ["gmail.com", "yahoo.com", "yahoo.co.in", "outlook.com", "hotmail.com", "icloud.com", "rediffmail.com", "proton.me", "protonmail.com", "live.com"];
/** Edits needed to turn one word into the other; swapping two neighbours counts as one. */
function distance(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => (i ? (j ? 0 : i) : j)));
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) { const c = a[i - 1] === b[j - 1] ? 0 : 1; d[i]![j] = Math.min(d[i - 1]![j]! + 1, d[i]![j - 1]! + 1, d[i - 1]![j - 1]! + c); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i]![j] = Math.min(d[i]![j]!, d[i - 2]![j - 2]! + 1); }
  return d[a.length]![b.length]!;
}
/** An address that could work, tidied up, or null. Deliberately loose: only sending a message proves an address. */
export function cleanEmail(v: string): string | null {
  const e = v.normalize("NFKC").trim().replace(/^mailto:/i, "").replace(/[.,;]+$/, "");
  return /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[^\s@.\d]{2,}$/.test(e) && e.length <= 254 ? e : null;
}
/** "asha@gmial.com" → "asha@gmail.com" when the domain is a near miss of a common one. */
export function emailTypo(email: string): string | null {
  const at = email.lastIndexOf("@"), dom = email.slice(at + 1).toLowerCase();
  if (at < 1 || !dom || COMMON.includes(dom)) return null;
  const hit = COMMON.map((c) => ({ c, d: distance(dom, c) })).sort((a, b) => a.d - b.d)[0]!;
  // One slip, or two in a long name. A real short domain like "mail.com" is left alone.
  return hit.d === 1 && dom !== "mail.com" && dom !== "ymail.com" ? `${email.slice(0, at)}@${hit.c}` : hit.d === 2 && dom.length >= 9 && dom[0] === hit.c[0] ? `${email.slice(0, at)}@${hit.c}` : null;
}
/** Whole days, hours, minutes and seconds until a moment; null once it has passed. */
export function timeLeft(to: number, now: number) {
  const s = Math.ceil((to - now) / 1000);
  return !Number.isFinite(s) || s <= 0 ? null : { days: Math.floor(s / 86400), hours: Math.floor(s / 3600) % 24, minutes: Math.floor(s / 60) % 60, seconds: s % 60 };
}
