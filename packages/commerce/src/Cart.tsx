import { useId, useRef, useState } from "react";
import type { ReactNode } from "react";
import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { Button, cx, useReducedMotion } from "@aadi-ui/react";
import { haptic } from "@aadi-ui/social";
import { useShop, percentOff } from "./money";
import type { Money } from "./money";
import { ShopIcon } from "./icons";
import { Price } from "./Price";
import { AddButton } from "./Product";
import type { Product } from "./Product";
import "./cart.css";

/* ================================================================== line item */

export interface CartLine {
  id: string;
  product: Product;
  qty: number;
  /** "UK 7 · Lagoon". */
  variant?: string;
  /** Price fell since it was added. */
  priceDrop?: Money;
  /** Can't be bought now (out of stock / not deliverable): reason. */
  unavailable?: string;
}

export interface CartLineItemProps {
  /** The bag line: product, quantity, size/colour, prices. */
  line: CartLine;
  /** Called with the new value. */
  onQuantityChange?: (q: number) => void;
  /**
   * Old name for `onQuantityChange`; still works.
   * @deprecated Use `onQuantityChange`.
   */
  onQtyChange?: (q: number) => void;
  /** Called by Remove (button or swipe); offer Undo. */
  onRemove: () => void;
  /** Shows Save for later and is called by it. */
  onSaveForLater?: () => void;
  /** Saved-for-later list: shows "Move to bag" instead of the stepper. */
  saved?: boolean;
  /** For a saved item: shows Move to bag and is called by it. */
  onMoveToCart?: () => void;
  /** Swipe left to reveal actions; a long swipe removes. Default true. */
  swipe?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

const ACTION_W = 88;

/**
 * A bag row: photo, name, variant, price, quantity stepper and text actions (Save
 * for later, Remove). Swipe left to reveal Save / Delete, or swipe all the way to
 * delete; the parent shows "Undo". Every swipe action is also a visible button.
 */
export function CartLineItem({ line, onQuantityChange, onQtyChange: onQtyChangeDeprecated, onRemove, onSaveForLater, saved, onMoveToCart, swipe = true, className }: CartLineItemProps) {
  const onQtyChange = onQuantityChange ?? onQtyChangeDeprecated;
  const reduced = useReducedMotion();
  const shop = useShop(line.product.price.currency);
  const x = useMotionValue(0);
  const row = useRef<HTMLLIElement>(null);
  const drag = useRef<{ id: number; sx: number; sy: number; base: number; dir: 0 | 1 | -1 } | null>(null);
  const [open, setOpen] = useState(false);
  const actions = onSaveForLater && !saved ? 2 : 1;
  const reveal = ACTION_W * actions;
  const fullOpacity = useTransform(x, (v) => (Math.abs(v) > reveal + 60 ? 1 : 0));
  const p = line.product;
  const settle = (to: number) => animate(x, to, reduced ? { duration: 0 } : { type: "spring", stiffness: 500, damping: 40 });
  const titleId = useId();
  const lineTotal: Money = { amount: p.price.amount * line.qty, currency: p.price.currency };
  const wasTotal = p.was ? { amount: p.was.amount * line.qty, currency: p.was.currency } : null;
  return (
    <li ref={row} className={cx("lkc-line", className)} data-unavailable={line.unavailable ? "" : undefined} aria-labelledby={titleId}>
      {swipe && (
        <div className="lkc-line__under" aria-hidden="true">
          {onSaveForLater && !saved && (
            <button type="button" tabIndex={-1} className="lkc-line__swipeact" data-kind="save" onClick={onSaveForLater}>
              <ShopIcon name="bookmark" size={20} />
              Save
            </button>
          )}
          <button type="button" tabIndex={-1} className="lkc-line__swipeact" data-kind="delete" onClick={onRemove}>
            <ShopIcon name="trash" size={20} />
            Delete
          </button>
          <motion.span className="lkc-line__full" style={{ opacity: fullOpacity }} />
        </div>
      )}
      <motion.div
        className="lkc-line__card"
        style={{ x }}
        onPointerDown={(e) => {
          if (!swipe || e.button !== 0 || (e.target as HTMLElement).closest("button, a, input, select")) return;
          drag.current = { id: e.pointerId, sx: e.clientX, sy: e.clientY, base: x.get(), dir: 0 };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d || d.id !== e.pointerId) return;
          const dx = e.clientX - d.sx;
          const dy = e.clientY - d.sy;
          if (d.dir === 0) {
            if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
            d.dir = Math.abs(dx) > Math.abs(dy) ? 1 : -1; // horizontal swipe vs vertical scroll
            if (d.dir === 1) e.currentTarget.setPointerCapture(e.pointerId);
          }
          if (d.dir !== 1) return;
          const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
          const v = d.base + dx;
          // Only toward the actions (left in LTR); rubber-band past the end.
          const toward = rtl ? Math.max(0, v) : Math.min(0, v);
          x.set(toward);
        }}
        onPointerUp={(e) => {
          const d = drag.current;
          drag.current = null;
          if (!d || d.id !== e.pointerId || d.dir !== 1) return;
          const w = row.current?.clientWidth ?? 360;
          const v = Math.abs(x.get());
          const sign = Math.sign(x.get()) || -1;
          if (v > Math.min(w * 0.6, reveal + 120)) {
            haptic("medium");
            settle(sign * w).then(() => onRemove());
          } else if (v > reveal / 2) {
            settle(sign * reveal);
            setOpen(true);
          } else {
            settle(0);
            setOpen(false);
          }
        }}
        onPointerCancel={() => {
          drag.current = null;
          settle(open ? -reveal : 0);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape" && open) {
            settle(0);
            setOpen(false);
          }
        }}
      >
        <img className="lkc-line__img" src={p.image} alt="" loading="lazy" decoding="async" />
        <div className="lkc-line__body">
          <p className="lkc-line__title" id={titleId}>
            {p.brand && <span className="lkc-line__brand">{p.brand} </span>}
            {p.title}
          </p>
          {(line.variant || p.size) && <p className="lkc-line__variant">{line.variant ?? p.size}</p>}
          <Price price={lineTotal} was={wasTotal} size="sm" showOff={percentOff(lineTotal, wasTotal) >= 1} />
          {line.qty > 1 && <p className="lkc-line__each">{shop.format(p.price)} each</p>}
          {line.priceDrop && (
            <p className="lkc-line__drop">
              <ShopIcon name="arrowUp" size={12} strokeWidth={2.4} style={{ transform: "rotate(180deg)" }} /> Price dropped by {shop.format(line.priceDrop)}
            </p>
          )}
          {line.unavailable && <p className="lkc-line__warn">{line.unavailable}</p>}
          <div className="lkc-line__actions">
            {saved ? (
              <button type="button" className="lkc-textbtn" onClick={onMoveToCart}>
                Move to bag
              </button>
            ) : (
              onQtyChange &&
              !line.unavailable && (
                <AddButton value={line.qty} onValueChange={(q) => (q === 0 ? onRemove() : onQtyChange(q))} name={p.title} max={Math.min(p.maxQty ?? 10, p.stock ?? 10)} size="sm" variant="filled" />
              )
            )}
            {onSaveForLater && !saved && (
              <button type="button" className="lkc-textbtn" onClick={onSaveForLater}>
                Save for later
              </button>
            )}
            <button type="button" className="lkc-textbtn" data-tone="danger" onClick={onRemove}>
              Remove
            </button>
          </div>
        </div>
      </motion.div>
    </li>
  );
}

/* ================================================================== free delivery */

export interface FreeDeliveryProgressProps {
  /** Current bag subtotal. */
  subtotal: Money;
  /** Subtotal that unlocks free delivery. */
  threshold: Money;
  /** Extra class on the root element. */
  className?: string;
}

/** "Add ₹120 more for free delivery" with a filling bar; "You get free delivery" when met. */
export function FreeDeliveryProgress({ subtotal, threshold, className }: FreeDeliveryProgressProps) {
  const shop = useShop(subtotal.currency);
  const reduced = useReducedMotion();
  const pct = Math.min(100, Math.round((subtotal.amount / Math.max(1, threshold.amount)) * 100));
  const left: Money = { amount: Math.max(0, threshold.amount - subtotal.amount), currency: subtotal.currency };
  const done = left.amount === 0;
  const label = done ? "You get free delivery" : `Add ${shop.format(left)} more for free delivery`;
  return (
    <div className={cx("lkc-freedel", className)} data-done={done || undefined}>
      <p className="lkc-freedel__text">
        <ShopIcon name={done ? "check" : "truck"} size={16} strokeWidth={2.2} />
        {label}
      </p>
      <div className="lkc-freedel__bar" role="progressbar" aria-label="Progress to free delivery" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-valuetext={label}>
        <motion.span className="lkc-freedel__fill" initial={false} animate={{ width: `${pct}%` }} transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 200, damping: 30 }} />
      </div>
    </div>
  );
}

/* ================================================================== summary */

export interface SummaryLine {
  label: ReactNode;
  amount: Money;
  /** "deal" shows the amount as a saving (green, with a minus). "free" shows "Free". */
  tone?: "deal" | "free" | "muted";
  /** Small explanation under the label. */
  info?: ReactNode;
}

export interface OrderSummaryProps {
  /** Rows: label, amount, and optional discount/free/info flags. */
  lines: SummaryLine[];
  /** Total to pay. */
  total: Money;
  /** Label of the total row. Default "Total". */
  totalLabel?: string;
  /** "You save ₹540 on this order". */
  savings?: Money;
  /** Under the total ("Inclusive of all taxes"). Defaults to the market's tax note. */
  note?: ReactNode;
  /** Heading. Default "Price details". */
  title?: string;
  /** Extra class on the root element. */
  className?: string;
}

/** Price details as a description list: subtotal, savings, delivery, tax, total, "You save …". */
export function OrderSummary({ lines, total, totalLabel = "Total", savings, note, title = "Price details", className }: OrderSummaryProps) {
  const shop = useShop(total.currency);
  const id = useId();
  return (
    <section className={cx("lkc-summary", className)} aria-labelledby={id}>
      <h3 className="lkc-summary__title" id={id}>
        {title}
      </h3>
      <dl className="lkc-summary__list">
        {lines.map((l, i) => (
          <div key={i} className="lkc-summary__row" data-tone={l.tone}>
            <dt>
              {l.label}
              {l.info && <span className="lkc-summary__info">{l.info}</span>}
            </dt>
            <dd>{l.tone === "free" ? "Free" : l.tone === "deal" ? `−${shop.format({ ...l.amount, amount: Math.abs(l.amount.amount) })}` : shop.format(l.amount)}</dd>
          </div>
        ))}
        <div className="lkc-summary__row lkc-summary__total">
          <dt>{totalLabel}</dt>
          <dd>{shop.format(total)}</dd>
        </div>
      </dl>
      <p className="lkc-summary__note">{note ?? shop.text.taxNote}</p>
      {savings && savings.amount > 0 && (
        <p className="lkc-summary__save">
          <ShopIcon name="tag" size={15} strokeWidth={2.2} /> You save {shop.format(savings)} on this order
        </p>
      )}
    </section>
  );
}

/* ================================================================== coupon input */

export interface CouponInputProps {
  /** Called with the trimmed code. */
  onApply: (code: string) => void;
  /** Result of the last attempt. */
  status?: { ok: boolean; message: string } | null;
  /** Shows progress on Apply. */
  applying?: boolean;
  /** Shows a View coupons link and is called by it. */
  onBrowse?: () => void;
  /** Extra class on the root element. */
  className?: string;
}

/** Code field + Apply. Upper-cases as you type; error/success announced and tied to the field. */
export function CouponInput({ onApply, status, applying, onBrowse, className }: CouponInputProps) {
  const [code, setCode] = useState("");
  const id = useId();
  return (
    <div className={cx("lkc-cinput", className)}>
      <form
        className="lkc-cinput__row"
        onSubmit={(e) => {
          e.preventDefault();
          if (code.trim()) onApply(code.trim());
        }}
      >
        <label htmlFor={id} className="lk-sr-only">
          Coupon code
        </label>
        <ShopIcon name="ticket" size={18} />
        <input
          id={id}
          className="lkc-cinput__input"
          placeholder="Enter coupon code"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase().replace(/\s/g, ""))}
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          aria-invalid={status && !status.ok ? true : undefined}
          aria-describedby={status ? `${id}-s` : undefined}
        />
        <Button type="submit" variant="plain" size="sm" loading={applying} loadingLabel="Applying coupon" disabled={!code.trim()}>
          Apply
        </Button>
      </form>
      {status && (
        <p id={`${id}-s`} className="lkc-cinput__status" data-ok={status.ok || undefined} role={status.ok ? "status" : "alert"}>
          <ShopIcon name={status.ok ? "check" : "alert"} size={14} strokeWidth={2.4} /> {status.message}
        </p>
      )}
      {onBrowse && (
        <button type="button" className="lkc-link lkc-cinput__browse" onClick={onBrowse}>
          View all coupons
        </button>
      )}
    </div>
  );
}

/* ================================================================== steps */

export interface CheckoutStepsProps {
  /** Step names, in order. */
  steps: string[];
  /** Index of the current step, from 0. */
  current: number;
  /** Go back to a completed step. */
  onStep?: (i: number) => void;
  /** Extra class on the root element. */
  className?: string;
}

/** Bag → Address → Payment. Done steps are ticked (and clickable to go back); the current one is aria-current="step". */
export function CheckoutSteps({ steps, current, onStep, className }: CheckoutStepsProps) {
  return (
    <nav className={cx("lkc-steps", className)} aria-label="Checkout progress">
      <ol>
        {steps.map((s, i) => {
          const state = i < current ? "done" : i === current ? "current" : "todo";
          const inner = (
            <>
              <span className="lkc-steps__dot" aria-hidden="true">
                {state === "done" ? <ShopIcon name="check" size={13} strokeWidth={3} /> : i + 1}
              </span>
              <span className="lkc-steps__label">
                {s}
                {state === "done" && <span className="lk-sr-only">, done</span>}
              </span>
            </>
          );
          return (
            <li key={s} data-state={state} aria-current={state === "current" ? "step" : undefined}>
              {state === "done" && onStep ? (
                <button type="button" className="lkc-steps__btn" onClick={() => onStep(i)}>
                  {inner}
                </button>
              ) : (
                <span className="lkc-steps__btn">{inner}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/* ================================================================== place order */

export interface PlaceOrderBarProps {
  /** Amount to pay. */
  total: Money;
  /** Called by Place order. */
  onPlace: () => void;
  /** Button text; default "Pay ₹1,234" ("Place order" for cash on delivery). */
  label?: string;
  /** Cash on delivery: the button reads "Place order" rather than "Pay". */
  cod?: boolean;
  /** Shows progress on the button. */
  placing?: boolean;
  /** Disables the control: not focusable or clickable, shown dimmed. */
  disabled?: boolean;
  /** "View details" scrolls to the summary. */
  onDetails?: () => void;
  /** Small text above the button (terms, savings). */
  note?: ReactNode;
  /** Extra class on the root element. */
  className?: string;
}

/** Sticky total + the one primary action. Keeps its width while placing (spinner), blocks double taps. */
export function PlaceOrderBar({ total, onPlace, label, cod, placing, disabled, onDetails, note, className }: PlaceOrderBarProps) {
  const shop = useShop(total.currency);
  const text = label ?? (cod ? "Place order" : `Pay ${shop.format(total)}`);
  return (
    <div className={cx("lkc-placebar", className)}>
      <div className="lkc-placebar__total">
        <span className="lkc-placebar__amount">{shop.format(total)}</span>
        {onDetails ? (
          <button type="button" className="lkc-link lkc-placebar__details" onClick={onDetails}>
            View price details
          </button>
        ) : (
          note && <span className="lkc-placebar__note">{note}</span>
        )}
      </div>
      <Button variant="filled" size="lg" onClick={onPlace} loading={placing} loadingLabel="Placing your order" disabled={disabled} className="lkc-placebar__btn">
        {text}
      </Button>
    </div>
  );
}
