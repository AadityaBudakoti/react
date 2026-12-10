import { createContext, useContext, useMemo } from "react";
import type { ReactNode } from "react";

/** Supported currencies. Amounts are always integers in minor units (paise / cents). */
export type Currency = "INR" | "EUR" | "USD";

/** The market a currency implies: drives tax notes, "MRP" wording, payment methods, address forms. */
export type Market = "IN" | "EU" | "US";

/** A price: integer minor units (₹12.50 = 1250) so sums never drift. */
export interface Money {
  amount: number;
  currency: Currency;
}

export const MARKET_OF: Record<Currency, Market> = { INR: "IN", EUR: "EU", USD: "US" };
/** Default locale per currency. Override with ShopProvider's `locale`. */
export const DEFAULT_LOCALE: Record<Currency, string> = { INR: "en-IN", EUR: "de-DE", USD: "en-US" };

/** Build a Money from a major-unit number: money(1299, "INR") → ₹1,299. */
export function money(major: number, currency: Currency): Money {
  return { amount: Math.round(major * 100), currency };
}

export interface FormatMoneyOptions {
  locale?: string;
  /** Drop ".00" on whole amounts. Default: true for INR (₹1,299), false for EUR/USD ($12.00). */
  trimZeroFraction?: boolean;
  /** "₹1.2L", "$12K" for tight spaces. */
  compact?: boolean;
  /** Always show a sign ("+₹40", "−₹120"). */
  signed?: boolean;
}

const fmtCache = new Map<string, Intl.NumberFormat>();
function nf(locale: string, opts: Intl.NumberFormatOptions) {
  const k = locale + JSON.stringify(opts);
  let f = fmtCache.get(k);
  if (!f) {
    f = new Intl.NumberFormat(locale, opts);
    fmtCache.set(k, f);
  }
  return f;
}

/**
 * "₹1,23,456", "12,99 €", "$12.99". Uses the currency's own locale unless one is
 * given, so Indian grouping and euro symbol placement come out right.
 */
export function formatMoney(m: Money, o: FormatMoneyOptions = {}): string {
  const locale = o.locale ?? DEFAULT_LOCALE[m.currency];
  const major = m.amount / 100;
  const whole = m.amount % 100 === 0;
  const trim = o.trimZeroFraction ?? m.currency === "INR";
  const opts: Intl.NumberFormatOptions = {
    style: "currency",
    currency: m.currency,
    ...(o.compact ? { notation: "compact", maximumFractionDigits: 1 } : trim && whole ? { minimumFractionDigits: 0, maximumFractionDigits: 0 } : {}),
    ...(o.signed ? { signDisplay: "exceptZero" } : {}),
  };
  try {
    return nf(locale, opts).format(major).replace(/-/g, "−");
  } catch {
    return `${m.currency} ${major.toFixed(whole && trim ? 0 : 2)}`;
  }
}

/** Whole-percent discount from a compare-at price, rounded down (never overstate a saving). */
export function percentOff(price: Money, was?: Money | null): number {
  if (!was || was.amount <= price.amount || was.amount <= 0) return 0;
  return Math.floor(((was.amount - price.amount) / was.amount) * 100);
}

export const addMoney = (a: Money, b: Money): Money => ({ amount: a.amount + b.amount, currency: a.currency });
export const mulMoney = (a: Money, n: number): Money => ({ amount: Math.round(a.amount * n), currency: a.currency });
export const zero = (currency: Currency): Money => ({ amount: 0, currency });
export const sumMoney = (items: Money[], currency: Currency): Money => items.reduce((s, m) => addMoney(s, m), zero(currency));

/* ------------------------------------------------------------------ market conventions */

export interface MarketText {
  /** Label for the compare-at price. */
  wasLabel: string;
  /** Tax note under a price. */
  taxNote: string;
  /** Discount text: "35% off" (IN/US) or "−35 %" (EU). */
  off: (pct: number, locale: string) => string;
  /** Postal code field. */
  postalLabel: string;
  postalPattern: RegExp;
  postalHint: string;
}

export const MARKET_TEXT: Record<Market, MarketText> = {
  IN: {
    wasLabel: "MRP",
    taxNote: "Inclusive of all taxes",
    off: (p) => `${p}% off`,
    postalLabel: "PIN code",
    postalPattern: /^[1-9][0-9]{5}$/,
    postalHint: "6 digits",
  },
  EU: {
    wasLabel: "Was",
    taxNote: "Incl. VAT",
    off: (p, l) => `−${new Intl.NumberFormat(l, { style: "percent" }).format(p / 100)}`,
    postalLabel: "Postcode",
    postalPattern: /^[A-Za-z0-9][A-Za-z0-9 -]{2,9}$/,
    postalHint: "",
  },
  US: {
    wasLabel: "List price",
    taxNote: "Tax calculated at checkout",
    off: (p) => `${p}% off`,
    postalLabel: "ZIP code",
    postalPattern: /^\d{5}(-\d{4})?$/,
    postalHint: "5 digits",
  },
};

/* ------------------------------------------------------------------ context */

export interface ShopContextValue {
  currency: Currency;
  market: Market;
  locale: string;
  text: MarketText;
  format: (m: Money, o?: Omit<FormatMoneyOptions, "locale">) => string;
  /** Format a whole number in the shop locale ("1,23,456"). */
  number: (n: number) => string;
}

const ShopContext = createContext<ShopContextValue | null>(null);

export interface ShopProviderProps {
  /** Currency for every price inside; also picks the market (INR → India, EUR → EU, USD → US). Default "INR". */
  currency?: Currency;
  /** Override the locale (e.g. "fr-FR" or "en-IE" for euros, "hi-IN" for rupees). */
  locale?: string;
  /** Override the market (rarely: e.g. USD prices for an EU audience). */
  market?: Market;
  /** The shop UI. */
  children: ReactNode;
}

function makeValue(currency: Currency, locale?: string, market?: Market): ShopContextValue {
  const loc = locale ?? DEFAULT_LOCALE[currency];
  const mk = market ?? MARKET_OF[currency];
  return {
    currency,
    market: mk,
    locale: loc,
    text: MARKET_TEXT[mk],
    format: (m, o) => formatMoney(m, { ...o, locale: loc }),
    number: (n) => nf(loc, {}).format(n),
  };
}

/** Sets currency, locale and market conventions for every commerce component inside. */
export function ShopProvider({ currency = "INR", locale, market, children }: ShopProviderProps) {
  const value = useMemo(() => makeValue(currency, locale, market), [currency, locale, market]);
  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}

const fallbacks = new Map<Currency, ShopContextValue>();
/**
 * Shop settings. Without a ShopProvider, follows the currency of the money being
 * shown (pass it), else INR.
 */
export function useShop(currencyHint?: Currency): ShopContextValue {
  const ctx = useContext(ShopContext);
  if (ctx && (!currencyHint || currencyHint === ctx.currency)) return ctx;
  const c = currencyHint ?? "INR";
  let v = fallbacks.get(c);
  if (!v) {
    v = makeValue(c);
    fallbacks.set(c, v);
  }
  return v;
}
