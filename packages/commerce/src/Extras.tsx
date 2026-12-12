import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { motion } from "motion/react";
import { Button, Switch, cx, useNow, useReducedMotion } from "@aadi-ui/react";
import { Pressable, haptic } from "@aadi-ui/social";
import { useShop } from "./money";
import type { Money } from "./money";
import { ShopIcon } from "./icons";
import { RatingStars } from "./Price";
import type { Product } from "./Product";
import { DeliverySlotPicker } from "./Address";
import type { DeliveryDay, DeliverySlot } from "./Address";
import "./extras.css";

/* ================================================================== compare */

export interface CompareAttribute {
  id: string;
  label: string;
  /** Value per product id. */
  values: Record<string, ReactNode>;
  /** Which product wins this row (gets a "Best" mark). */
  best?: string;
}

export interface CompareTableProps {
  /** Products to compare (columns). */
  products: Product[];
  /** Rows: label, value per product, and how to pick the best. */
  attributes: CompareAttribute[];
  /** Shows Remove per column and is called by it. */
  onRemove?: (p: Product) => void;
  /** Table caption (also its accessible name). Default "Compare products". */
  caption?: string;
  /** Extra class on the root element. */
  className?: string;
}

const flat = (v: ReactNode) => (typeof v === "string" || typeof v === "number" ? String(v) : JSON.stringify(v));

/**
 * Side-by-side comparison: a real table (row and column headers), the attribute
 * column sticky while it scrolls sideways, "Only differences" to hide rows that
 * match, and a "Best" mark where one product clearly wins.
 */
export function CompareTable({ products, attributes, onRemove, caption = "Compare products", className }: CompareTableProps) {
  const shop = useShop(products[0]?.price.currency);
  const [diff, setDiff] = useState(false);
  const rows = useMemo(() => (diff ? attributes.filter((a) => new Set(products.map((p) => flat(a.values[p.id]))).size > 1) : attributes), [diff, attributes, products]);
  const hidden = attributes.length - rows.length;
  return (
    <div className={cx("lkc-compare", className)}>
      <div className="lkc-compare__bar">
        <Switch checked={diff} onCheckedChange={setDiff}>
          Only differences
        </Switch>
        {diff && hidden > 0 && (
          <span className="lkc-compare__hidden" role="status">
            {hidden} matching {hidden === 1 ? "row" : "rows"} hidden
          </span>
        )}
      </div>
      <div className="lkc-compare__scroll" tabIndex={0} role="region" aria-label={`${caption}, scrolls sideways`}>
        <table className="lkc-compare__table">
          <caption className="lk-sr-only">{caption}</caption>
          <thead>
            <tr>
              <td className="lkc-compare__corner" />
              {products.map((p) => (
                <th key={p.id} scope="col" className="lkc-compare__prod">
                  <img src={p.image} alt="" loading="lazy" decoding="async" />
                  <span className="lkc-compare__name">{p.title}</span>
                  <span className="lkc-compare__price">{shop.format(p.price)}</span>
                  {onRemove && (
                    <Pressable className="lkc-compare__x" aria-label={`Remove ${p.title} from comparison`} onClick={() => onRemove(p)}>
                      <ShopIcon name="close" size={14} strokeWidth={2.4} />
                    </Pressable>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((a) => (
              <tr key={a.id}>
                <th scope="row">{a.label}</th>
                {products.map((p) => (
                  <td key={p.id} data-best={a.best === p.id || undefined}>
                    {a.values[p.id] ?? "—"}
                    {a.best === p.id && <span className="lkc-compare__best">Best</span>}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ================================================================== stores */

export interface Store {
  id: string;
  name: string;
  address: string;
  distanceKm: number;
  open: boolean;
  /** "Open until 9 PM" / "Opens 10 AM". */
  hours: string;
  /** Stock of the item you're looking at. */
  stock?: "in" | "low" | "out";
}

export interface StorePickerProps {
  /** Stores with distance, hours and stock. */
  stores: Store[];
  /** Id of the chosen store, or null. */
  value: string | null;
  /** Called with the id of the store the user picks. */
  onValueChange?: (id: string) => void;
  /**
   * Old name for `onValueChange`; still works.
   * @deprecated Use `onValueChange`.
   */
  onChange?: (id: string) => void;
  /** Group name. Default "Choose a store". */
  legend?: string;
  /** Extra class on the root element. */
  className?: string;
}

const STOCK: Record<NonNullable<Store["stock"]>, string> = { in: "In stock", low: "Only a few left", out: "Out of stock" };

/** Nearby stores as radio cards: distance, open now, and stock for this item in words. */
export function StorePicker({ stores, value, onValueChange, onChange: onChangeDeprecated, legend = "Choose a store", className }: StorePickerProps) {
  const onChange = onValueChange ?? onChangeDeprecated ?? (() => {});
  const shop = useShop();
  const name = useId();
  const km = (d: number) => (shop.market === "US" ? `${new Intl.NumberFormat(shop.locale, { maximumFractionDigits: 1 }).format(d * 0.621)} mi` : `${new Intl.NumberFormat(shop.locale, { maximumFractionDigits: 1 }).format(d)} km`);
  return (
    <fieldset className={cx("lkc-stores", className)}>
      <legend className="lkc-addrs__legend">{legend}</legend>
      {stores.map((s) => (
        <label key={s.id} className="lkc-store" data-checked={value === s.id || undefined}>
          <input type="radio" name={name} checked={value === s.id} onChange={() => onChange(s.id)} className="lkc-addr__radio" />
          <span className="lkc-store__text">
            <span className="lkc-store__head">
              <span className="lkc-store__name">{s.name}</span>
              <span className="lkc-store__km">{km(s.distanceKm)}</span>
            </span>
            <span className="lkc-store__addr">{s.address}</span>
            <span className="lkc-store__meta">
              <span data-open={s.open || undefined} className="lkc-store__open">
                {s.open ? "Open" : "Closed"}
              </span>{" "}
              · {s.hours}
              {s.stock && (
                <>
                  {" "}
                  · <span className="lkc-store__stock" data-stock={s.stock}>{STOCK[s.stock]}</span>
                </>
              )}
            </span>
          </span>
        </label>
      ))}
    </fieldset>
  );
}

/* ================================================================== scanner */

export interface ScanButtonProps {
  /** Called when pressed (open the Scanner). */
  onClick: () => void;
  /** Accessible name. Default "Scan a barcode". */
  label?: string;
  /** Button size in px. Default 44. */
  size?: number;
  /** Extra class on the root element. */
  className?: string;
}

/** Raised round scan button with a glass lens; the primary action of in-store mode. */
export function ScanButton({ onClick, label = "Scan a product", size = 64, className }: ScanButtonProps) {
  return (
    <Pressable className={cx("lkc-scanbtn", className)} aria-label={label} onClick={onClick} pressScale={0.92} hapticKind="medium" style={{ width: size, height: size }}>
      <span className="lkc-scanbtn__lens" aria-hidden="true">
        <ShopIcon name="scan" size={Math.round(size * 0.42)} strokeWidth={2} />
      </span>
    </Pressable>
  );
}

export interface ScannerProps {
  /** Whether it is shown (controlled). */
  open: boolean;
  /** Called with `false` when the user dismisses it (close button, Escape, backdrop). */
  onOpenChange?: (open: boolean) => void;
  /**
   * Old name for `onOpenChange`; still works.
   * @deprecated Use `onOpenChange`.
   */
  onClose?: () => void;
  /** Camera stream (getUserMedia). Without one, a placeholder frame is shown. */
  stream?: MediaStream | null;
  /** Called with a code from the camera (your detector) or typed manually. */
  onCode: (code: string) => void;
  /** Result to show after a scan (product found / not found). */
  result?: ReactNode;
  /** Dialog title. Default "Scan a barcode". */
  title?: string;
  /** Validates manual codes (default: 8–14 digits, EAN/UPC/GTIN). */
  pattern?: RegExp;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Full-screen scanner: viewfinder with a thin moving beam (still with reduced
 * motion), torch-free instructions, and "Enter code manually" for people who
 * can't aim a camera. A modal dialog; Esc closes; focus returns.
 */
export function Scanner({ open, onOpenChange, onClose: onCloseDeprecated, stream, onCode, result, title = "Scan a barcode", pattern = /^\d{8,14}$/, className }: ScannerProps) {
  const onClose = useCallback(() => (onOpenChange ? onOpenChange(false) : onCloseDeprecated?.()), [onOpenChange, onCloseDeprecated]);
  const reduced = useReducedMotion();
  const video = useRef<HTMLVideoElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const back = useRef<Element | null>(null);
  const [manual, setManual] = useState(false);
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  const id = useId();
  useEffect(() => {
    if (!open) return;
    back.current = document.activeElement;
    setManual(false);
    setCode("");
    setErr("");
    requestAnimationFrame(() => root.current?.querySelector<HTMLElement>("[data-first]")?.focus());
    return () => (back.current as HTMLElement | null)?.focus?.({ preventScroll: true });
  }, [open]);
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    v.srcObject = stream ?? null;
    if (stream) void v.play().catch(() => undefined);
  }, [stream, open, manual]);
  if (!open) return null;
  return (
    <div
      ref={root}
      className={cx("lkc-scanner", className)}
      role="dialog"
      aria-modal="true"
      aria-labelledby={`${id}-t`}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          onClose();
        }
        if (e.key === "Tab") {
          // keep focus inside
          const f = Array.from(root.current?.querySelectorAll<HTMLElement>("button, input, [tabindex='0']") ?? []).filter((x) => !x.hasAttribute("disabled"));
          if (!f.length) return;
          const i = f.indexOf(document.activeElement as HTMLElement);
          if (e.shiftKey && i <= 0) (e.preventDefault(), f[f.length - 1]!.focus());
          else if (!e.shiftKey && i === f.length - 1) (e.preventDefault(), f[0]!.focus());
        }
      }}
    >
      <div className="lkc-scanner__top">
        <Pressable className="lkc-scanner__close" aria-label="Close scanner" data-first="" onClick={onClose}>
          <ShopIcon name="close" size={20} strokeWidth={2.4} />
        </Pressable>
        <h2 className="lkc-scanner__title" id={`${id}-t`}>
          {title}
        </h2>
        <span />
      </div>
      {!manual ? (
        <div className="lkc-scanner__view">
          {stream ? <video ref={video} autoPlay playsInline muted aria-hidden="true" /> : <span className="lkc-scanner__placeholder" aria-hidden="true" />}
          <div className="lkc-scanner__frame" aria-hidden="true">
            <i /><i /><i /><i />
            <span className="lkc-scanner__beam" data-still={reduced || undefined} />
          </div>
          <p className="lkc-scanner__hint">Point the camera at the barcode. It scans by itself.</p>
        </div>
      ) : (
        <form
          className="lkc-scanner__manual"
          onSubmit={(e) => {
            e.preventDefault();
            if (!pattern.test(code)) return setErr("Enter the 8–14 digits under the barcode");
            haptic("success");
            onCode(code);
          }}
        >
          <div className="lkc-field" data-error={err ? "" : undefined}>
            <label htmlFor={`${id}-c`} className="lkc-field__label">
              Barcode number
            </label>
            <input id={`${id}-c`} className="lkc-field__input" inputMode="numeric" autoComplete="off" value={code} onChange={(e) => (setCode(e.target.value.replace(/\D/g, "")), setErr(""))} aria-invalid={err ? true : undefined} aria-describedby={err ? `${id}-e` : undefined} />
            {err && (
              <span id={`${id}-e`} className="lkc-field__error" role="alert">
                {err}
              </span>
            )}
          </div>
          <Button type="submit" variant="filled" size="lg">
            Look up
          </Button>
        </form>
      )}
      <div className="lkc-scanner__bottom">
        <div className="lkc-scanner__result" role="status" data-empty={result ? undefined : ""}>
          {result}
        </div>
        <button type="button" className="lkc-scanner__switch" onClick={() => setManual((m) => !m)}>
          {manual ? "Use the camera" : "Enter code manually"}
        </button>
      </div>
    </div>
  );
}

/* ================================================================== reviews */

export interface RatingSummaryProps {
  /** Average rating, 0–5. */
  average: number;
  /** Counts for 5★ … 1★. */
  counts: [number, number, number, number, number];
  /** Makes each bar a filter; called with its star count. */
  onFilter?: (stars: number) => void;
  /** The star filter that's on (its bar shows pressed). */
  active?: number | null;
  /** Extra class on the root element. */
  className?: string;
}

/** Big average, stars, and a 5→1 histogram (each bar is a button to filter, with its % in text). */
export function RatingSummary({ average, counts, onFilter, active = null, className }: RatingSummaryProps) {
  const shop = useShop();
  const total = counts.reduce((a, b) => a + b, 0);
  return (
    <div className={cx("lkc-rsum", className)}>
      <div className="lkc-rsum__big">
        <span className="lkc-rsum__avg" aria-hidden="true">
          {new Intl.NumberFormat(shop.locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(average)}
        </span>
        <RatingStars value={average} count={total} showValue={false} size={14} />
      </div>
      <ul className="lkc-rsum__bars" aria-label="Rating breakdown">
        {counts.map((c, i) => {
          const stars = 5 - i;
          const pct = total ? Math.round((c / total) * 100) : 0;
          const label = `${stars} star${stars === 1 ? "" : "s"}: ${pct}% (${shop.number(c)})`;
          const inner = (
            <>
              <span className="lkc-rsum__n" aria-hidden="true">
                {stars}★
              </span>
              <span className="lkc-rsum__bar" aria-hidden="true">
                <span style={{ width: `${pct}%` }} />
              </span>
              <span className="lkc-rsum__pct" aria-hidden="true">
                {pct}%
              </span>
              <span className="lk-sr-only">{label}</span>
            </>
          );
          return <li key={stars}>{onFilter ? <button type="button" className="lkc-rsum__row" aria-pressed={active === stars} data-on={active === stars || undefined} onClick={() => onFilter(stars)}>{inner}</button> : <span className="lkc-rsum__row">{inner}</span>}</li>;
        })}
      </ul>
    </div>
  );
}

export interface Review {
  id: string;
  author: string;
  rating: number;
  title?: string;
  body: string;
  date: string;
  verified?: boolean;
  /** Size / colour bought. */
  variant?: string;
  helpful?: number;
  photos?: string[];
}

export interface ReviewCardProps {
  /** The review: author, rating, text, photos, verified purchase. */
  review: Review;
  /** Whether you marked it helpful. */
  helpful?: boolean;
  /** Shows Helpful and is called with the new state. */
  onHelpful?: (on: boolean) => void;
  /** Shows Report and is called by it. */
  onReport?: () => void;
  /** Heading level for the review title (default 3). */
  headingLevel?: 2 | 3 | 4 | 5;
  /** Extra class on the root element. */
  className?: string;
}

/** One review: stars, title, body (expandable), who and when, "Verified purchase", Helpful toggle. */
export function ReviewCard({ review: r, helpful, onHelpful, onReport, headingLevel = 3, className }: ReviewCardProps) {
  const H = `h${headingLevel}` as "h3";
  const shop = useShop();
  const [open, setOpen] = useState(false);
  const long = r.body.length > 220;
  const id = useId();
  return (
    <article className={cx("lkc-review", className)} aria-labelledby={id}>
      <RatingStars value={r.rating} showValue={false} size={13} />
      <H className="lkc-review__title" id={id}>
        {r.title ?? `${r.rating}-star review`}
      </H>
      <p className="lkc-review__body" data-clamped={long && !open ? "" : undefined} id={`${id}-b`}>
        {r.body}
      </p>
      {long && (
        <button type="button" className="lkc-textbtn" aria-expanded={open} aria-controls={`${id}-b`} onClick={() => setOpen((o) => !o)}>
          {open ? "Show less" : "Read more"}
        </button>
      )}
      {r.photos && r.photos.length > 0 && (
        <div className="lkc-review__photos">
          {r.photos.map((p, i) => (
            <img key={i} src={p} alt={`Photo ${i + 1} from ${r.author}`} loading="lazy" decoding="async" />
          ))}
        </div>
      )}
      <p className="lkc-review__meta">
        {r.author} · {r.date}
        {r.variant && ` · ${r.variant}`}
        {r.verified && (
          <span className="lkc-review__verified">
            <ShopIcon name="check" size={12} strokeWidth={2.8} /> Verified purchase
          </span>
        )}
      </p>
      {(onHelpful || onReport) && (
        <div className="lkc-review__actions">
          {onHelpful && (
            <button type="button" className="lkc-chip" data-on={helpful || undefined} aria-pressed={!!helpful} onClick={() => onHelpful(!helpful)}>
              <ShopIcon name="upvote" size={14} strokeWidth={2.2} /> Helpful{(r.helpful ?? 0) + (helpful ? 1 : 0) > 0 ? ` (${shop.number((r.helpful ?? 0) + (helpful ? 1 : 0))})` : ""}
            </button>
          )}
          {onReport && (
            <button type="button" className="lkc-textbtn" onClick={onReport}>
              Report
            </button>
          )}
        </div>
      )}
    </article>
  );
}

/* ================================================================== quote */

export interface QuoteFactor {
  label: string;
  impact: "up" | "down" | "neutral";
  /** "+₹500" / "−₹1,200". */
  amount?: string;
}

export interface QuoteCardProps {
  /** "Your Nimbus 12 is worth". */
  title: string;
  /** Quoted amount. */
  amount: Money;
  /** "₹18,500 – ₹21,000 depending on inspection". */
  range?: string;
  /** What changed the quote (condition, accessories), with their effect. */
  factors?: QuoteFactor[];
  /** Price held until. */
  expiresAt?: number;
  /** Shows the accept button and is called by it. */
  onAccept?: () => void;
  /** Accept button text. Default "Accept quote". */
  acceptLabel?: string;
  /** Shows Recalculate and is called by it. */
  onRecalculate?: () => void;
  /** Appears with a soft glow (off with reduced motion). */
  reveal?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Instant quote (recommerce / trade-in): a luminous glass card that materialises,
 * the price large and centred, what moved it up or down, how long it's held, and
 * the next step. The price is announced when it appears.
 */
export function QuoteCard({ title, amount, range, factors = [], expiresAt, onAccept, acceptLabel = "Sell now", onRecalculate, reveal = true, className }: QuoteCardProps) {
  const shop = useShop(amount.currency);
  const reduced = useReducedMotion();
  const now = useNow(60000, expiresAt != null);
  const leftH = expiresAt != null && now != null ? Math.max(0, Math.ceil((expiresAt - now) / 3600000)) : null;
  return (
    <motion.section
      className={cx("lkc-quote", className)}
      aria-label="Your quote"
      initial={reveal && !reduced ? { opacity: 0, scale: 0.94, filter: "blur(8px)" } : false}
      animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
      transition={{ duration: 0.55, ease: [0.2, 0.8, 0.2, 1] }}
    >
      <span className="lkc-quote__glow" aria-hidden="true" />
      <p className="lkc-quote__title">{title}</p>
      <p className="lkc-quote__amount" role="status">
        {shop.format(amount)}
      </p>
      {range && <p className="lkc-quote__range">{range}</p>}
      {factors.length > 0 && (
        <ul className="lkc-quote__factors">
          {factors.map((f) => (
            <li key={f.label} data-impact={f.impact}>
              <ShopIcon name={f.impact === "up" ? "arrowUp" : f.impact === "down" ? "arrowUp" : "minus"} size={13} strokeWidth={2.6} style={f.impact === "down" ? { transform: "rotate(180deg)" } : undefined} />
              <span>{f.label}</span>
              {f.amount && <span className="lkc-quote__famt">{f.amount}</span>}
              <span className="lk-sr-only">{f.impact === "up" ? " (raises the price)" : f.impact === "down" ? " (lowers the price)" : ""}</span>
            </li>
          ))}
        </ul>
      )}
      {leftH != null && <p className="lkc-quote__exp">Price held for {leftH} {leftH === 1 ? "hour" : "hours"}</p>}
      <div className="lkc-quote__actions">
        {onAccept && (
          <Button variant="filled" size="lg" onClick={onAccept}>
            {acceptLabel}
          </Button>
        )}
        {onRecalculate && (
          <Button variant="plain" onClick={onRecalculate}>
            Change answers
          </Button>
        )}
      </div>
    </motion.section>
  );
}

/* ================================================================== appointments */

export interface AppointmentService {
  id: string;
  label: string;
  /** "20 min". */
  duration?: string;
}

export interface AppointmentPickerProps {
  /** Services to book. */
  services: AppointmentService[];
  /** Days to offer. */
  days: DeliveryDay[];
  /** Time slots per day id. */
  slots: Record<string, DeliverySlot[]>;
  /** Chosen `{ service, day, slot }` (controlled). */
  value: { service: string | null; day: string; slot: string | null };
  /** Called with the new `{ service, day, slot }` on every pick. */
  onValueChange?: (v: { service: string | null; day: string; slot: string | null }) => void;
  /**
   * Old name for `onValueChange`; still works.
   * @deprecated Use `onValueChange`.
   */
  onChange?: (v: { service: string | null; day: string; slot: string | null }) => void;
  /** Extra class on the root element. */
  className?: string;
}

/** Book a store visit (eye test, repair, fitting): service, then day and time. */
export function AppointmentPicker({ services, days, slots, value, onValueChange, onChange: onChangeDeprecated, className }: AppointmentPickerProps) {
  const onChange = onValueChange ?? onChangeDeprecated ?? (() => {});
  const id = useId();
  return (
    <div className={cx("lkc-appt", className)}>
      <fieldset className="lkc-appt__services">
        <legend className="lkc-field__label">Service</legend>
        <div className="lkc-aform__chips">
          {services.map((s) => (
            <label key={s.id} className="lkc-pillradio">
              <input type="radio" name={`${id}-s`} checked={value.service === s.id} onChange={() => onChange({ ...value, service: s.id })} />
              <span>
                {s.label}
                {s.duration && <span className="lkc-appt__dur"> · {s.duration}</span>}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <DeliverySlotPicker days={days} slots={slots} value={{ day: value.day, slot: value.slot }} onValueChange={(v) => onChange({ ...value, ...v })} dayLegend="Day" timeLegend="Time" />
    </div>
  );
}
