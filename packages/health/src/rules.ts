/** The pack's rules, with no React. Nothing here judges health: limits are for typing slips only. */
export type HealthDate = string | number | Date;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
export const isDay = (d: HealthDate): d is string => typeof d === "string" && DAY.test(d);
/** ms for a date, or null. "2026-12-29" means that calendar day, whatever the zone. */
export function toMs(d: HealthDate | null | undefined): number | null {
  if (d === null || d === undefined || d === "") return null;
  if (isDay(d)) { const v = Date.parse(`${d}T12:00:00Z`); return Number.isFinite(v) && new Date(v).toISOString().slice(0, 10) === d ? v : null; }
  const v = new Date(d).getTime();
  return Number.isFinite(v) ? v : null;
}
/** "2026-12-29" for an instant in a time zone. */
export const dayIn = (d: HealthDate, timeZone: string): string | null => { if (isDay(d)) return toMs(d) === null ? null : d; const m = toMs(d); return m === null ? null : new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(m).slice(0, 10); };
export const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 864e5);
/** Minutes after midnight in a time zone. */
export function minutesIn(d: HealthDate, timeZone: string): number { const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(d)).map((x) => [x.type, x.value])); return +(p.hour ?? 0) * 60 + +(p.minute ?? 0); }

/** Age on a day: days for the first month, months until two, then years. null for a missing, impossible or future birth date. */
export function ageOn(birth: string | null | undefined, today: string): { n: number; unit: "day" | "month" | "year" } | null {
  if (!birth || toMs(birth) === null || !isDay(birth) || birth > today) return null;
  const [y, m, d] = birth.split("-").map(Number) as [number, number, number], [Y, M, D] = today.split("-").map(Number) as [number, number, number];
  const months = (Y - y) * 12 + (M - m) - (D < d ? 1 : 0);
  if (months < 1) return { n: daysBetween(birth, today), unit: "day" };
  return months < 24 ? { n: months, unit: "month" } : { n: Math.floor(months / 12), unit: "year" };
}

const UNIT: Record<string, string> = { ug: "microgram", "µg": "microgram", "μg": "microgram", mcg: "microgram", microgram: "microgram", micrograms: "microgram", iu: "international unit", u: "unit", unit: "unit", units: "unit", cc: "ml", ml: "ml", mg: "mg", g: "g", gm: "g", gms: "g" };
/**
 * A strength or dose written the way that's hardest to misread: a zero before the
 * point and never one after it, commas in thousands, and "micrograms" and "units"
 * in full. Anything it doesn't understand comes back untouched.
 */
export function safeDose(text: string): string {
  return text.replace(/(^|[^\d.,])(\d{1,3}(?:,\d{2,3})*,\d{3}(?:\.\d+)?|\d*\.?\d+|\d+\.)\s*(micrograms?|mcg|µg|μg|ug|mg|gms?|g|ml|cc|iu|units?|u)(?![a-zA-Z])/gi, (all, lead: string, n: string, u: string) => {
    const v = Number(n.replace(/,/g, "")), w = UNIT[u.toLowerCase()];
    if (!Number.isFinite(v) || !w) return all;
    return `${lead}${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 10 }).format(v)} ${w}${w.length > 2 && v !== 1 ? "s" : ""}`;
  });
}

const HALF: Record<string, number> = { "½": 0.5, "1/2": 0.5, "¼": 0.25, "1/4": 0.25, "¾": 0.75, "3/4": 0.75, "1½": 1.5, "1 1/2": 1.5 };
/**
 * "1-0-1" as amounts for morning, afternoon and night (or morning, afternoon,
 * evening, night when there are four). null for anything else. Letter codes such
 * as OD or BD are refused on purpose: they're read in more than one way.
 */
export function parsePattern(text: string): number[] | null {
  const p = text.normalize("NFC").replace(/[०-९]/g, (c) => String(c.charCodeAt(0) - 0x966)).trim().split(/\s*[-–—+]\s*/);
  if (p.length !== 3 && p.length !== 4) return null;
  const n = p.map((x) => (x in HALF ? HALF[x]! : /^\d(\.\d{1,2})?$/.test(x) ? Number(x) : NaN));
  return n.every((x) => x >= 0 && x <= 9) && n.some((x) => x > 0) ? n : null;
}
export const amountText = (n: number) => { const w = Math.floor(n), f = n - w, s = f === 0.5 ? "½" : f === 0.25 ? "¼" : f === 0.75 ? "¾" : f ? String(n) : ""; return f && !["½", "¼", "¾"].includes(s) ? s : `${w || (s ? "" : 0)}${s}`; };

/** Which part of the day a time falls in. */
export const partOfDay = (mins: number): "morning" | "afternoon" | "evening" | "night" => (mins < 240 ? "night" : mins < 720 ? "morning" : mins < 1020 ? "afternoon" : mins < 1230 ? "evening" : "night");

/** As-needed medicine over a rolling 24 hours, not a calendar day: midnight doesn't make another one safe. */
export function asNeededState(taken: HealthDate[], now: number, rule: { maxPerDay?: number; hoursApart?: number }) {
  const t = taken.map(toMs).filter((x): x is number => x !== null && x <= now + 6e4).sort((a, b) => b - a), recent = t.filter((x) => now - x < 864e5);
  const waitGap = rule.hoursApart && t[0] !== undefined ? t[0] + rule.hoursApart * 36e5 : 0, over = rule.maxPerDay !== undefined && recent.length >= rule.maxPerDay;
  return { count: recent.length, last: t[0] ?? null, over, until: over ? null : waitGap > now ? waitGap : null };
}

export type VitalKind = "bp" | "glucose" | "temp" | "weight" | "spo2" | "pulse";
export interface VitalUnit { unit: string; /** To the main unit. */ toMain: (n: number) => number; fromMain: (n: number) => number; digits: number }
const same = (unit: string, digits = 0): VitalUnit => ({ unit, toMain: (n) => n, fromMain: (n) => n, digits });
/** Units (the first is the main one) and the limits outside which a number is probably a typing slip. These are not health limits. */
export const VITALS: Record<VitalKind, { units: VitalUnit[]; typo: [number, number]; typo2?: [number, number] }> = {
  bp: { units: [same("mmHg")], typo: [50, 300], typo2: [20, 200] },
  // 1 mmol/L of glucose is 18.016 mg/dL (its molar mass is 180.16 g).
  glucose: { units: [same("mg/dL"), { unit: "mmol/L", toMain: (n) => n * 18.016, fromMain: (n) => n / 18.016, digits: 1 }], typo: [20, 800] },
  temp: { units: [{ ...same("°F", 1) }, { unit: "°C", toMain: (n) => (n * 9) / 5 + 32, fromMain: (n) => ((n - 32) * 5) / 9, digits: 1 }], typo: [77, 113] },
  weight: { units: [same("kg", 1), { unit: "lb", toMain: (n) => n * 0.45359237, fromMain: (n) => n / 0.45359237, digits: 1 }], typo: [0.4, 350] },
  spo2: { units: [same("%")], typo: [40, 100] },
  pulse: { units: [same("bpm")], typo: [25, 250] },
};
/** Digits as typed in any Indian script, comma or point, to a number. NaN when it isn't one. */
export function readNumber(v: string): number { const s = v.replace(/\p{Nd}/gu, (c) => { const code = c.codePointAt(0)!; if (code < 128) return c; let z = code; while (code - z < 9 && /\p{Nd}/u.test(String.fromCodePoint(z - 1))) z--; return String(code - z); }).trim().replace(",", "."); return /^\d+(\.\d*)?$|^\.\d+$/.test(s) ? Number(s) : NaN; }
export type SlipCheck = { kind: "ok" } | { kind: "swapped" } | { kind: "unlikely"; other?: { unit: string } };
/** Looks for typing slips: numbers swapped, a digit too many, the wrong unit. */
export function checkSlip(kind: VitalKind, value: number, unit: string, value2?: number): SlipCheck {
  const v = VITALS[kind], u = v.units.find((x) => x.unit === unit) ?? v.units[0]!, inside = (n: number, [a, b]: [number, number]) => n >= a && n <= b;
  if (kind === "bp" && value2 !== undefined) { if (value2 > value && inside(value2, v.typo) && inside(value, v.typo2!)) return { kind: "swapped" }; return inside(value, v.typo) && inside(value2, v.typo2!) && value > value2 ? { kind: "ok" } : { kind: "unlikely" }; }
  if (inside(u.toMain(value), v.typo)) return { kind: "ok" };
  const o = v.units.find((x) => x !== u && inside(x.toMain(value), v.typo));
  return { kind: "unlikely", ...(o ? { other: { unit: o.unit } } : null) };
}

/** Where a number sits against a range someone else set. null when there's nothing to compare. */
export function against(value: number | string | null | undefined, low?: number, high?: number): "in" | "above" | "below" | null {
  if (typeof value !== "number" || !Number.isFinite(value) || (low === undefined && high === undefined)) return null;
  return high !== undefined && value > high ? "above" : low !== undefined && value < low ? "below" : "in";
}
/** Digits of an ABHA number, and what's wrong with it. */
export function readAbha(v: string): { digits: string; state: "empty" | "ok" | "aadhaar" | "short" | "long" } {
  const digits = v.replace(/\p{Nd}/gu, (c) => String(readNumber(c))).replace(/\D/g, "");
  return { digits, state: !digits ? "empty" : digits.length === 14 ? "ok" : digits.length === 12 ? "aadhaar" : digits.length < 14 ? "short" : "long" };
}
export const abhaText = (d: string) => [d.slice(0, 2), d.slice(2, 6), d.slice(6, 10), d.slice(10, 14)].filter(Boolean).join("-");
