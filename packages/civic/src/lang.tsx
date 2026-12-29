import { createContext, useContext, useMemo, type ReactNode } from "react";
import { en, hi, type CivicKey, type CivicStrings } from "./strings";

/** Text you supply: one string, or one per language. */
export type LocalText = string | ({ en: string } & Record<string, string | undefined>);
export type CivicDate = string | number | Date;

export interface CivicContextValue {
  /** Current language, e.g. "en" or "hi". */
  lang: string;
  /** BCP 47 locale for dates and numbers, e.g. "hi-IN". */
  locale: string;
  timeZone: string;
  /** A built-in label with its values filled in. */
  s: (key: CivicKey, vars?: Record<string, string | number>) => string;
  /** Picks the current language from your own text (falls back to English). */
  t: (text: LocalText) => string;
  /** The language `t` would actually use for this text. */
  tLang: (text: LocalText) => string;
  num: (n: number, options?: Intl.NumberFormatOptions) => string;
  /** "29 December 2026" ("short": "29 Dec"; "full": with weekday; "time": "4:30 pm"). Empty string for a bad date. */
  date: (d: CivicDate, style?: "medium" | "short" | "full" | "time" | "datetime") => string;
  /** Whole calendar days from `now` to `d` in the time zone (negative = past). null for a bad date. */
  daysUntil: (d: CivicDate, now: number) => number | null;
}

const isDay = (d: CivicDate): d is string => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d);
/** ms for a date, or null. "2026-12-29" means that calendar day, whatever the zone. */
export function toMs(d: CivicDate | null | undefined): number | null {
  if (d === null || d === undefined || d === "") return null;
  const v = isDay(d) ? Date.parse(`${d}T12:00:00Z`) : new Date(d).getTime();
  return Number.isFinite(v) ? v : null;
}
/** Hindi says the part of the day ("सुबह 10:00"), not am and pm. */
export const clockOptions = (locale: string): Intl.DateTimeFormatOptions => ({ hour: "numeric", minute: "2-digit", hour12: true, ...(locale.startsWith("hi") ? { dayPeriod: "short" as const } : null) });
/** Day number (days since 1970) of an instant in a time zone. */
function dayNumber(d: CivicDate, timeZone: string): number | null {
  if (isDay(d)) { const v = Date.parse(`${d}T00:00:00Z`); return Number.isFinite(v) ? v / 864e5 : null; }
  const ms = toMs(d);
  if (ms === null) return null;
  const p = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(ms);
  return Date.parse(`${p.slice(0, 10)}T00:00:00Z`) / 864e5;
}

function make(lang: string, locale: string, timeZone: string, strings: CivicStrings): CivicContextValue {
  const s = (key: CivicKey, vars?: Record<string, string | number>) => strings[key].replace(/\{(\w+)\}/g, (m, k: string) => (vars && k in vars ? String(vars[k]) : m));
  const tLang = (x: LocalText) => (typeof x === "string" ? lang : x[lang] ? lang : "en");
  return {
    lang, locale, timeZone, s, tLang,
    t: (x) => (typeof x === "string" ? x : x[lang] || x.en),
    num: (n, o) => (Number.isFinite(n) ? new Intl.NumberFormat(locale, o).format(n) : "–"),
    date: (d, style = "medium") => {
      const ms = toMs(d);
      if (ms === null) return "";
      const zone = isDay(d) ? "UTC" : timeZone;
      const o: Intl.DateTimeFormatOptions = style === "short" ? { day: "numeric", month: "short" } : style === "full" ? { weekday: "long", day: "numeric", month: "long" } : style === "time" ? clockOptions(locale) : style === "datetime" ? { day: "numeric", month: "short", ...clockOptions(locale) } : { day: "numeric", month: "long", year: "numeric" };
      return new Intl.DateTimeFormat(locale, { ...o, timeZone: zone }).format(ms);
    },
    daysUntil: (d, now) => { const a = dayNumber(d, timeZone), b = dayNumber(now, timeZone); return a === null || b === null ? null : Math.round(a - b); },
  };
}

const Ctx = createContext<CivicContextValue>(make("en", "en-IN", "Asia/Kolkata", en));
/** Language, dates and labels for the civic pack. Works without a provider (English, India). */
export const useCivic = () => useContext(Ctx);

export interface CivicProviderProps {
  /** "en" and "hi" are built in. For any other language pass `strings` too. Default "en". */
  lang?: string;
  /** Locale for dates and numbers. Default: the language with "-IN". */
  locale?: string;
  /** Time zone every date and deadline is worked out in. Default "Asia/Kolkata". */
  timeZone?: string;
  /** Your own wording, or another language. Missing keys fall back to the built-in text. */
  strings?: Partial<CivicStrings>;
  children: ReactNode;
}

/** Sets the language, time zone and wording for every civic component inside, and marks the content with its language. */
export function CivicProvider({ lang = "en", locale, timeZone = "Asia/Kolkata", strings, children }: CivicProviderProps) {
  const v = useMemo(() => make(lang, locale ?? (lang.includes("-") ? lang : `${lang}-IN`), timeZone, { ...en, ...(lang.split("-")[0] === "hi" ? hi : null), ...strings }), [lang, locale, timeZone, strings]);
  return <Ctx.Provider value={v}><div className="lkv-root" lang={lang}>{children}</div></Ctx.Provider>;
}

export interface CivicLanguage {
  /** Language code, e.g. "hi". */
  code: string;
  /** Its name in its own script, e.g. "हिन्दी". */
  name: string;
  /** Not translated yet: shown, but can't be chosen. */
  disabled?: boolean;
}
export const DEFAULT_LANGUAGES: CivicLanguage[] = [{ code: "en", name: "English" }, { code: "hi", name: "हिन्दी" }];

export interface LanguageSwitchProps {
  /** Languages, each named in its own script. Default English and Hindi. */
  languages?: CivicLanguage[];
  /** Current language code. */
  value: string;
  /** Called with the new language code. Store it, and set `<html lang>` too. */
  onValueChange: (code: string) => void;
  className?: string;
}

/**
 * Language choice with every language written in its own script, so people can
 * find theirs without reading the current one. Up to three show side by side;
 * more become a native list.
 */
export function LanguageSwitch({ languages = DEFAULT_LANGUAGES, value, onValueChange, className }: LanguageSwitchProps) {
  const { s } = useCivic();
  if (languages.length > 3)
    return (
      <select className={["lkv-lang lkv-lang--list", className].filter(Boolean).join(" ")} aria-label={s("language")} value={value} onChange={(e) => onValueChange(e.target.value)}>
        {languages.map((l) => <option key={l.code} value={l.code} lang={l.code} disabled={l.disabled}>{l.name}</option>)}
      </select>
    );
  return (
    <div className={["lkv-lang", className].filter(Boolean).join(" ")} role="group" aria-label={s("language")}>
      {languages.map((l) => <button key={l.code} type="button" lang={l.code} aria-pressed={l.code === value} disabled={l.disabled} onClick={() => l.code !== value && onValueChange(l.code)}>{l.name}</button>)}
    </div>
  );
}
