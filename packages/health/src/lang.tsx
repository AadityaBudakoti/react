import { createContext, useContext, useMemo, type ReactNode } from "react";
import { dayIn, daysBetween, isDay, toMs, type HealthDate } from "./rules";
import { en, hi, type HealthKey, type HealthStrings } from "./strings";

/** Text you supply: one string, or one per language. */
export type HealthText = string | ({ en: string } & Record<string, string | undefined>);
export interface HealthContextValue {
  lang: string;
  locale: string;
  timeZone: string;
  /** A built-in label with its values filled in. */
  s: (key: HealthKey, vars?: Record<string, string | number>) => string;
  /** Picks the current language from your own text (falls back to English). */
  t: (text: HealthText) => string;
  num: (n: number, digits?: number) => string;
  /** "29 December 2026"; "short": "29 Dec"; "time": "8:00 am"; "both": "29 Dec, 8:00 am". Empty for a bad date. */
  date: (d: HealthDate | null | undefined, style?: "medium" | "short" | "time" | "both" | "month") => string;
  /** "today, 8:00 am", "yesterday", or the date. */
  near: (d: HealthDate, now: number | null) => string;
  /** "1 day" or "{n} days". */
  days: (n: number) => string;
}
function make(lang: string, locale: string, timeZone: string, words: HealthStrings): HealthContextValue {
  const s = (key: HealthKey, vars?: Record<string, string | number>) => words[key].replace(/\{(\w+)\}/g, (m, k: string) => (vars && k in vars ? String(vars[k]) : m));
  const clock: Intl.DateTimeFormatOptions = { hour: "numeric", minute: "2-digit", hour12: true, ...(locale.startsWith("hi") ? { dayPeriod: "short" as const } : null) };
  const date: HealthContextValue["date"] = (d, style = "medium") => {
    const ms = toMs(d);
    if (ms === null) return "";
    const o: Intl.DateTimeFormatOptions = style === "short" ? { day: "numeric", month: "short" } : style === "time" ? clock : style === "both" ? { day: "numeric", month: "short", ...clock } : style === "month" ? { month: "long", year: "numeric" } : { day: "numeric", month: "long", year: "numeric" };
    return new Intl.DateTimeFormat(locale, { ...o, timeZone: isDay(d!) ? "UTC" : timeZone }).format(ms);
  };
  const num = (n: number, digits = 2) => (Number.isFinite(n) ? new Intl.NumberFormat(locale, { maximumFractionDigits: digits }).format(n) : "–");
  return {
    lang, locale, timeZone, s, date, num,
    t: (x) => (typeof x === "string" ? x : x[lang] || x.en),
    days: (n) => (n === 1 ? s("day") : s("days", { n: num(n) })),
    near: (d, now) => {
      if (now === null || toMs(d) === null) return date(d, isDay(d) ? "medium" : "both");
      const gap = daysBetween(dayIn(d, timeZone)!, dayIn(now, timeZone)!), time = isDay(d) ? "" : `, ${date(d, "time")}`;
      return gap === 0 ? `${s("today").toLocaleLowerCase()}${time}` : gap === 1 ? `${s("yesterday").toLocaleLowerCase()}${time}` : gap > 300 || gap < -300 ? date(d) : `${date(d, "short")}${time}`;
    },
  };
}
const Ctx = createContext<HealthContextValue>(make("en", "en-IN", "Asia/Kolkata", en));
/** Language, dates and labels for the health pack. Works without a provider (English, India). */
export const useHealth = () => useContext(Ctx);

export interface HealthProviderProps {
  /** "en" and "hi" are built in. For any other language pass `strings` too. Default "en". */
  lang?: string;
  /** Locale for dates and numbers. Default: the language with "-IN". */
  locale?: string;
  /** Time zone days and dose times are worked out in. Default "Asia/Kolkata". */
  timeZone?: string;
  /** Your own wording, or another language. Missing keys fall back to the built-in text. */
  strings?: Partial<HealthStrings>;
  children: ReactNode;
}
/** Sets the language, time zone and wording for every health component inside. */
export function HealthProvider({ lang = "en", locale, timeZone = "Asia/Kolkata", strings, children }: HealthProviderProps) {
  const v = useMemo(() => make(lang, locale ?? (lang.includes("-") ? lang : `${lang}-IN`), timeZone, { ...en, ...(lang.split("-")[0] === "hi" ? hi : null), ...strings }), [lang, locale, timeZone, strings]);
  return <Ctx.Provider value={v}><div className="lkh-root" lang={lang}>{children}</div></Ctx.Provider>;
}
export const initials = (n: string) => { const w = n.trim().split(/\s+/).filter(Boolean), f = (x?: string) => x?.match(/^\P{M}\p{M}*/u)?.[0]?.toLocaleUpperCase() ?? ""; return f(w[0]) + (w.length > 1 ? f(w[w.length - 1]) : ""); };
