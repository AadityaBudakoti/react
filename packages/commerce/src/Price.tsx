import { useEffect, useId, useState } from "react";
import type { ReactNode } from "react";
import { cx, useNow } from "@aadi-ui/react";
import { useShop, percentOff } from "./money";
import type { Money } from "./money";
import { ShopIcon } from "./icons";
import type { ShopIconName } from "./icons";
import "./base.css";

/* ================================================================== Price */

export interface PriceProps {
  /** The selling price. */
  price: Money;
  /** Compare-at price (MRP / list price / was). Shown struck through when higher. */
  was?: Money | null;
  /** Show the discount ("35% off" / "−35 %"). Default true when there is one. */
  showOff?: boolean;
  /** Tax note under the price ("Inclusive of all taxes"). */
  showTaxNote?: boolean;
  /** Per-unit suffix: "/kg", "/100 ml". */
  unit?: string;
  /** Text size. Default "md". */
  size?: "sm" | "md" | "lg";
  /** "inline" puts everything on one line; "stacked" puts was/discount under the price. */
  layout?: "inline" | "stacked";
  /** Extra class on the root element. */
  className?: string;
}

/**
 * The price, the compare-at price struck through and the saving, in the shop's
 * currency and market wording. Screen readers get one clear sentence ("Price
 * ₹1,299. MRP ₹1,999. 35% off") instead of a struck-through number they can't see.
 */
export function Price({ price, was, showOff = true, showTaxNote, unit, size = "md", layout = "inline", className }: PriceProps) {
  const shop = useShop(price.currency);
  const pct = percentOff(price, was);
  const now = shop.format(price);
  const old = was && pct > 0 ? shop.format(was) : null;
  const off = pct > 0 && showOff ? shop.text.off(pct, shop.locale) : null;
  const spoken = [`Price ${now}${unit ? ` ${unit.replace("/", "per ")}` : ""}`, old && `${shop.text.wasLabel} ${old}`, off].filter(Boolean).join(". ");
  return (
    <span className={cx("lkc-price", className)} data-size={size} data-layout={layout}>
      <span className="lk-sr-only">{spoken}</span>
      <span className="lkc-price__row" aria-hidden="true">
        <span className="lkc-price__now">
          {now}
          {unit && <span className="lkc-price__unit">{unit}</span>}
        </span>
        {layout === "inline" && old && <Was label={shop.text.wasLabel} value={old} />}
        {layout === "inline" && off && <span className="lkc-price__off">{off}</span>}
      </span>
      {layout === "stacked" && (old || off) && (
        <span className="lkc-price__row lkc-price__row--sub" aria-hidden="true">
          {old && <Was label={shop.text.wasLabel} value={old} />}
          {off && <span className="lkc-price__off">{off}</span>}
        </span>
      )}
      {showTaxNote && <span className="lkc-price__tax">{shop.text.taxNote}</span>}
    </span>
  );
}

function Was({ label, value }: { label: string; value: string }) {
  return (
    <span className="lkc-price__was">
      {label === "MRP" && <span className="lkc-price__mrp">MRP </span>}
      <s>{value}</s>
    </span>
  );
}

/* ================================================================== Rating */

export interface RatingStarsProps {
  /** 0–5. */
  value: number;
  /** Number of ratings. */
  count?: number;
  /** Star size in px. Default 14. */
  size?: number;
  /** Show the number ("4.3") next to the stars. Default true: the number carries the meaning, the stars echo it. */
  showValue?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

/** Five stars filled to the rating, plus the value and count as text. One spoken label. */
export function RatingStars({ value, count, size = 14, showValue = true, className }: RatingStarsProps) {
  const shop = useShop();
  const v = Math.max(0, Math.min(5, value));
  const shown = new Intl.NumberFormat(shop.locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(v);
  const countShort = count != null ? new Intl.NumberFormat(shop.locale, { notation: "compact", maximumFractionDigits: 1 }).format(count) : null;
  const label = `Rated ${shown} out of 5${count != null ? `, ${shop.number(count)} ${count === 1 ? "rating" : "ratings"}` : ""}`;
  return (
    <span className={cx("lkc-rating", className)} role="img" aria-label={label}>
      <span className="lkc-rating__stars" style={{ ["--s" as string]: `${size}px` }} aria-hidden="true">
        <span className="lkc-rating__base">{"★★★★★"}</span>
        <span className="lkc-rating__fill" style={{ width: `${(v / 5) * 100}%` }}>
          {"★★★★★"}
        </span>
      </span>
      {showValue && (
        <span className="lkc-rating__value" aria-hidden="true">
          {shown}
        </span>
      )}
      {countShort != null && (
        <span className="lkc-rating__count" aria-hidden="true">
          ({countShort})
        </span>
      )}
    </span>
  );
}

/* ================================================================== Badge */

export type BadgeTone = "deal" | "new" | "bestseller" | "sponsored" | "neutral" | "urgent" | "express";

export interface ProductBadgeProps {
  /** Colour: "neutral", "deal", "new", "bestseller", "eco"… */
  tone?: BadgeTone;
  /** Optional icon before the text. */
  icon?: ShopIconName;
  /** Badge text. */
  children: ReactNode;
  /** Extra class on the root element. */
  className?: string;
}

/** Small label on a product: "Bestseller", "New", "−20 %", "Sponsored", "10 min". */
export function ProductBadge({ tone = "neutral", icon, children, className }: ProductBadgeProps) {
  return (
    <span className={cx("lkc-badge", className)} data-tone={tone}>
      {icon && <ShopIcon name={icon} size={12} strokeWidth={2.2} filled />}
      {children}
    </span>
  );
}

/* ================================================================== Stock */

export interface StockNoteProps {
  /** Units left. Undefined = in stock, unknown count. */
  stock?: number;
  /** Show "Only N left" at or below this. */
  lowAt?: number;
  /** Shown for 0 stock: a "Notify me" button. */
  onNotify?: () => void;
  /** Shows "We'll let you know" instead of Notify me. */
  notified?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

/** "Only 3 left", "Out of stock · Notify me", or nothing. Never colour alone: always words. */
export function StockNote({ stock, lowAt = 5, onNotify, notified, className }: StockNoteProps) {
  if (stock == null || stock > lowAt) return null;
  if (stock <= 0)
    return (
      <span className={cx("lkc-stock", className)} data-state="out">
        Out of stock
        {onNotify && (
          <button type="button" className="lkc-link" onClick={onNotify} disabled={notified} aria-pressed={notified}>
            {notified ? "We’ll notify you" : "Notify me"}
          </button>
        )}
      </span>
    );
  return (
    <span className={cx("lkc-stock", className)} data-state="low">
      Only {stock} left
    </span>
  );
}

/* ================================================================== Countdown */

// useNow moved to @aadi-ui/react in 2.3 (commerce re-exports it from index.ts).

export interface CountdownProps {
  /** End time (ms). */
  endsAt: number;
  /** Text before the time. Default "Ends in". */
  label?: string;
  /** Text once it ends. Default "Sale ended". */
  endedText?: string;
  /** Called once when it reaches zero. */
  onEnd?: () => void;
  /** "chip" (tinted pill) or "plain" (text only). */
  variant?: "chip" | "plain";
  /** Extra class on the root element. */
  className?: string;
}

const two = (n: number) => String(n).padStart(2, "0");
function spokenLeft(s: number) {
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const part = (n: number, u: string) => `${n} ${u}${n === 1 ? "" : "s"}`;
  if (d) return `${part(d, "day")} ${part(h, "hour")}`;
  if (h) return `${part(h, "hour")} ${part(m, "minute")}`;
  return m ? part(m, "minute") : "less than a minute";
}

/**
 * Sale timer: "Ends in 02:14:09", or "Ends in 2d 4h" past a day. A silent timer
 * for screen readers (spoken to the minute), and "Sale ended" when done.
 */
export function Countdown({ endsAt, label = "Ends in", endedText = "Sale ended", onEnd, variant = "chip", className }: CountdownProps) {
  const now = useNow(1000);
  const left = now == null ? null : Math.max(0, Math.floor((endsAt - now) / 1000));
  const ended = left === 0;
  useEffect(() => {
    if (ended) onEnd?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ended]);
  let shown = "";
  if (left != null && !ended) {
    const d = Math.floor(left / 86400);
    shown = d > 0 ? `${d}d ${Math.floor((left % 86400) / 3600)}h` : `${two(Math.floor(left / 3600))}:${two(Math.floor((left % 3600) / 60))}:${two(left % 60)}`;
  }
  const urgent = left != null && left > 0 && left < 3600;
  return (
    <span className={cx("lkc-countdown", className)} data-variant={variant} data-urgent={urgent || undefined} data-ended={ended || undefined}>
      <ShopIcon name="clock" size={14} strokeWidth={2.2} />
      {ended ? (
        <span>{endedText}</span>
      ) : (
        <>
          <span aria-hidden="true">
            {label} <span className="lkc-countdown__t">{shown || "––:––:––"}</span>
          </span>
          <span className="lk-sr-only" role="timer" aria-live="off">
            {left == null ? label : `${label} ${spokenLeft(left)}`}
          </span>
        </>
      )}
    </span>
  );
}

/* ================================================================== Trust chips */

export interface TrustItem {
  icon: ShopIconName;
  label: string;
  /** Longer explanation, shown as a tooltip-like line on focus / in the expanded view. */
  detail?: string;
}

/** Default reassurance per market. */
export const DEFAULT_TRUST: Record<"IN" | "EU" | "US", TrustItem[]> = {
  IN: [
    { icon: "cash", label: "Cash on delivery", detail: "Pay when your order arrives" },
    { icon: "returns", label: "7-day easy returns", detail: "Free pickup from your door" },
    { icon: "shield", label: "Secure payments", detail: "UPI, cards and net banking" },
  ],
  EU: [
    { icon: "returns", label: "30-day returns", detail: "Free returns within 30 days" },
    { icon: "truck", label: "Free delivery over €50" },
    { icon: "shield", label: "Secure checkout", detail: "Your payment details are encrypted" },
  ],
  US: [
    { icon: "truck", label: "Free shipping over $35" },
    { icon: "returns", label: "Free returns", detail: "Within 30 days, no questions asked" },
    { icon: "shield", label: "Secure checkout", detail: "Your payment details are encrypted" },
  ],
};

export interface TrustChipsProps {
  /** Defaults to the shop market's set. */
  items?: TrustItem[];
  /** "row" scrolls horizontally; "grid" wraps (product pages). */
  layout?: "row" | "grid";
  /** Extra class on the root element. */
  className?: string;
}

/** Raised glass reassurance tokens ("Cash on delivery", "7-day easy returns"). */
export function TrustChips({ items, layout = "row", className }: TrustChipsProps) {
  const shop = useShop();
  const list = items ?? DEFAULT_TRUST[shop.market];
  const id = useId();
  return (
    // The row can scroll sideways; tabIndex lets keyboard users scroll it too.
    <ul className={cx("lkc-trust", className)} data-layout={layout} aria-label="Shopping guarantees" tabIndex={layout === "row" ? 0 : undefined}>
      {list.map((t, i) => (
        <li key={t.label} className="lkc-trust__chip">
          <span className="lkc-trust__icon" aria-hidden="true">
            <ShopIcon name={t.icon} size={18} />
          </span>
          <span className="lkc-trust__text">
            <span className="lkc-trust__label" id={`${id}-${i}`}>
              {t.label}
            </span>
            {t.detail && layout === "grid" && <span className="lkc-trust__detail">{t.detail}</span>}
            {t.detail && layout !== "grid" && <span className="lk-sr-only">. {t.detail}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}
