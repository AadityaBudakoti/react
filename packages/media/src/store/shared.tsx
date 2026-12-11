/**
 * Store model and small shared pieces (batch 7c): the app/game record the store components read,
 * price/size/count formatting, the rounded app icon and read-only stars. Safe on the server.
 */
import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { cx, formatBytes, useIsoLayoutEffect } from "@aadi-ui/react";
import { initialsOf } from "@aadi-ui/core";
import { MediaIcon } from "../icons";
import { formatPrice, placeholderColor } from "../browse/shared";

/** One screenshot. */
export interface StoreScreenshot {
  /** Image URL. */
  src: string;
  /** Frame it is shown in: "phone" (portrait) or "tablet" (landscape). Default "phone". */
  kind?: "phone" | "tablet";
  /** Text alternative ("Week view with three events"). */
  alt?: string;
}

/** One release in the version history. */
export interface StoreVersion {
  /** "4.2.1". */
  version: string;
  /** Release date (ISO "2026-12-02" or ms). */
  date: string | number;
  /** What changed. */
  notes: string;
}

/** Privacy label categories per card (generic, no platform wording). */
export interface StorePrivacy {
  /** Data used to track you across other companies' apps and websites. */
  tracking?: string[];
  /** Data linked to your identity. */
  linked?: string[];
  /** Data collected but not linked to you. */
  notLinked?: string[];
}

/** One in-app purchase. */
export interface StorePurchase {
  /** "Pro, yearly". */
  name: string;
  /** Price in whole currency units (decimals allowed). */
  price: number;
}

/** An app or game as the store components see it. Only `id` and `name` are required. */
export interface StoreApp {
  /** Stable id. */
  id: string;
  /** Display name. */
  name: string;
  /** One line under the name ("Plan your week"). */
  subtitle?: string;
  /** "app" (default) or "game". */
  kind?: "app" | "game";
  /** Developer / studio name. */
  developer?: string;
  /** Icon URL (square; corners are rounded in CSS). Missing: initials on `accent`. */
  icon?: string;
  /** Accent colour for placeholders and tinted surfaces. */
  accent?: string;
  /** Category ("Productivity"). */
  category?: string;
  /** Rank in its category chart (draws "#3 in Productivity"). */
  rank?: number;
  /** Price in whole currency units; 0 or undefined = free. */
  price?: number;
  /** Offers in-app purchases. */
  inAppPurchases?: boolean;
  /** Average rating 0–5. */
  rating?: number;
  /** Number of ratings. */
  ratingCount?: number;
  /** Share of ratings per star, 5★ first (5 numbers, any scale). */
  ratingDist?: number[];
  /** Age rating text ("4+", "12+", "17+"). */
  age?: string;
  /** Download size in bytes. */
  size?: number;
  /** Languages ("English", "Hindi"…). */
  languages?: string[];
  /** Device kinds it runs on ("Phone", "Tablet", "Laptop", "TV"). */
  compatibility?: string[];
  /** Screenshots, in order. */
  screenshots?: StoreScreenshot[];
  /** Full description. */
  description?: string;
  /** Version history, newest first. */
  versions?: StoreVersion[];
  /** Privacy labels. */
  privacy?: StorePrivacy;
  /** In-app purchases. */
  purchases?: StorePurchase[];
  /** Small label ("Editors’ Choice", "New"). */
  label?: string;
  /** Copyright line. */
  copyright?: string;
}

/* ------------------------------------------------------------------ formatting */

/** "Free", "₹299" or "€2,99" (whole amounts drop the decimals). */
export function priceText(price: number | undefined, currency = "INR", locale = "en-IN"): string {
  return !price ? "Free" : formatPrice(price, currency, locale);
}

/** "12.8K" (screen) for counts. */
export function compactCount(n: number, locale = "en-IN"): string {
  try {
    return new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 }).format(n);
  } catch {
    return String(n);
  }
}

/** "12,844" (spoken) for counts. */
export function fullNumber(n: number, locale = "en-IN"): string {
  try {
    return new Intl.NumberFormat(locale).format(n);
  } catch {
    return String(n);
  }
}

/** "4.6" with one decimal in the locale. */
export function ratingText(v: number, locale = "en-IN"): string {
  return new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(Math.max(0, Math.min(5, v)));
}

/** "182.4 MB", "1.2 GB" (uses the kit's `formatBytes`); "Size unknown" for missing. */
export function sizeText(bytes: number | undefined, locale = "en-IN"): string {
  return bytes == null || !(bytes >= 0) ? "Size unknown" : formatBytes(bytes, locale);
}

/** Spoken summary for names: "Lumen Notes, Productivity, rated 4.6 out of 5, free". */
export function appSpoken(a: StoreApp, opts: { currency?: string; locale?: string } = {}): string {
  const p: string[] = [a.name];
  if (a.subtitle) p.push(a.subtitle);
  if (a.category) p.push(a.category);
  if (a.rating != null && a.ratingCount) p.push(`rated ${ratingText(a.rating, opts.locale)} out of 5`);
  p.push(a.price ? priceText(a.price, opts.currency, opts.locale) : "free");
  if (a.inAppPurchases) p.push("offers in-app purchases");
  return p.join(", ");
}

/* ------------------------------------------------------------------ icon */

/** Props for `AppIcon`. */
export interface AppIconProps {
  /** The app (icon, name, accent). */
  app: Pick<StoreApp, "id" | "name" | "icon" | "accent">;
  /** Edge in px. Default 64. */
  size?: number;
  /** Load eagerly (above the fold). Default lazy. */
  eager?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Rounded-square app icon with a hairline edge (like a home-screen icon). Decorative: the name is
 * always next to it. A missing or broken image shows the initials on the accent colour.
 */
export function AppIcon({ app, size = 64, eager, className }: AppIconProps) {
  const [broken, setBroken] = useState<string | null>(null);
  const bad = !app.icon || broken === app.icon;
  return (
    <span className={cx("lkm-appicon", className)} aria-hidden="true" style={{ "--s": `${size}px`, "--lkm-ph": app.accent ?? placeholderColor(app.id) } as CSSProperties}>
      {bad ? <span className="lkm-appicon__ini">{initialsOf(app.name)}</span> : <img src={app.icon} alt="" width={size} height={size} loading={eager ? "eager" : "lazy"} decoding="async" draggable={false} onError={() => setBroken(app.icon ?? null)} />}
    </span>
  );
}

/* ------------------------------------------------------------------ stars */

/** Props for `Stars`. */
export interface StarsProps {
  /** 0–5 (fractions fill part of a star). */
  value: number;
  /** Star size in px. Default 12. */
  size?: number;
  /** Extra class on the root element. */
  className?: string;
}

/** Five small stars filled to `value`. Decorative: say the number in text next to it. */
export function Stars({ value, size = 12, className }: StarsProps) {
  const v = Math.max(0, Math.min(5, value));
  return (
    <span className={cx("lkm-stars", className)} aria-hidden="true" style={{ "--s": `${size}px`, "--v": v / 5 } as CSSProperties}>
      <span className="lkm-stars__bg">{[0, 1, 2, 3, 4].map((i) => <MediaIcon key={i} name="starFill" size={size} />)}</span>
      <span className="lkm-stars__fg">{[0, 1, 2, 3, 4].map((i) => <MediaIcon key={i} name="starFill" size={size} />)}</span>
    </span>
  );
}

/** "#3 in Productivity" or null. */
export function rankText(a: Pick<StoreApp, "rank" | "category">): string | null {
  return a.rank && a.category ? `#${a.rank} in ${a.category}` : a.rank ? `#${a.rank}` : null;
}

/* ------------------------------------------------------------------ contained overlays */

/** Props for `InBounds`. */
export interface InBoundsProps {
  /** Portal into the nearest `[data-lks-bounds]` frame; otherwise render in place. */
  contained?: boolean;
  /** The overlay. */
  children: ReactNode;
}

/**
 * Places a `contained` overlay (sheet, lightbox, story) in the nearest `[data-lks-bounds]` frame
 * (a phone mock-up, an app window) so it covers what you see, not a scrolling list or a card that
 * happens to be a containing block. Same convention as the dating and commerce kits.
 */
export function InBounds({ contained, children }: InBoundsProps) {
  const a = useRef<HTMLSpanElement>(null);
  const [host, setHost] = useState<HTMLElement | null>(null);
  useIsoLayoutEffect(() => {
    if (contained) setHost(a.current?.closest<HTMLElement>("[data-lks-bounds]") ?? null);
  }, [contained]);
  return (
    <>
      <span ref={a} hidden />
      {contained && host ? createPortal(children, host) : children}
    </>
  );
}
