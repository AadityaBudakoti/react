import { useEffect, useId, useRef, useState } from "react";
import type { ReactNode } from "react";
import { motion } from "motion/react";
import { Button, cx, useReducedMotion } from "@aadi-ui/react";
import { haptic } from "@aadi-ui/social";
import { useShop } from "./money";
import type { Money } from "./money";
import { ShopIcon } from "./icons";
import type { ShopIconName } from "./icons";
import type { Product } from "./Product";
import "./orders.css";

/* ================================================================== confirmation */

export interface OrderConfirmationProps {
  /** Order number shown and read out. */
  orderId: string;
  /** "Arriving Thu, 12 Dec" / "Arriving in 9 minutes". */
  eta: string;
  /** Amount paid. */
  total?: Money;
  /** "Paid with UPI" / "Pay ₹540 on delivery". */
  paymentNote?: string;
  /** Shows Track order and is called by it. */
  onTrack?: () => void;
  /** Shows Continue shopping and is called by it. */
  onContinue?: () => void;
  /** Extra class on the root element. */
  className?: string;
}

/** A check that draws itself, "Order placed", the order number and what happens next. Focus lands on the heading. */
export function OrderConfirmation({ orderId, eta, total, paymentNote, onTrack, onContinue, className }: OrderConfirmationProps) {
  const reduced = useReducedMotion();
  const shop = useShop(total?.currency);
  const h = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    h.current?.focus({ preventScroll: true });
    haptic("success");
  }, []);
  return (
    <section className={cx("lkc-done", className)} aria-labelledby={`${orderId}-h`}>
      <svg className="lkc-done__check" viewBox="0 0 80 80" width="88" height="88" aria-hidden="true">
        <motion.circle cx="40" cy="40" r="36" fill="none" stroke="currentColor" strokeWidth="5" initial={reduced ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.5, ease: "easeOut" }} />
        <motion.path d="M24 41l11 11 22-24" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" initial={reduced ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.35, delay: reduced ? 0 : 0.42, ease: "easeOut" }} />
      </svg>
      <h2 className="lkc-done__title" id={`${orderId}-h`} ref={h} tabIndex={-1}>
        Order placed
      </h2>
      <p className="lkc-done__eta">{eta}</p>
      <p className="lkc-done__meta">
        Order <span className="lkc-done__id">#{orderId}</span>
        {total && <> · {shop.format(total)}</>}
        {paymentNote && <> · {paymentNote}</>}
      </p>
      <div className="lkc-done__actions">
        {onTrack && (
          <Button variant="filled" size="lg" onClick={onTrack}>
            Track order
          </Button>
        )}
        {onContinue && (
          <Button variant="plain" size="lg" onClick={onContinue}>
            Continue shopping
          </Button>
        )}
      </div>
    </section>
  );
}

/* ================================================================== tracker */

export interface TrackStep {
  id: string;
  label: string;
  /** "Tue, 10 Dec · 9:41 AM". */
  time?: string;
  detail?: string;
  icon?: ShopIconName;
}

export interface OrderTrackerProps {
  /** Tracking steps with their state (done, current, delayed, skipped). */
  steps: TrackStep[];
  /** Index of the current step. */
  current: number;
  /** "delayed" (amber, with a reason) or "cancelled" (stops the line). */
  status?: "ok" | "delayed" | "cancelled";
  /** Headline status ("Arriving in 12 min"). */
  statusText?: string;
  /** Quick-commerce header: minutes left and rider. */
  etaMinutes?: number;
  /** Delivery partner; `onCall` adds a Call button. */
  rider?: { name: string; onCall?: () => void };
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Order timeline: done steps ticked, the current one gently pulsing (static with
 * reduced motion), later ones grey. A delay or cancellation is spelled out. With
 * `etaMinutes`, a quick-commerce header shows a countdown ring and the rider.
 */
export function OrderTracker({ steps, current, status = "ok", statusText, etaMinutes, rider, className }: OrderTrackerProps) {
  const reduced = useReducedMotion();
  const cur = steps[current];
  return (
    <section className={cx("lkc-track", className)} data-status={status} aria-label="Order status">
      {etaMinutes != null && status !== "cancelled" && (
        <div className="lkc-track__eta">
          <svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true" className="lkc-track__ring">
            <circle cx="32" cy="32" r="27" fill="none" stroke="currentColor" strokeOpacity=".15" strokeWidth="6" />
            <circle cx="32" cy="32" r="27" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeDasharray={`${Math.max(4, 170 - etaMinutes * 12)} 170`} transform="rotate(-90 32 32)" />
          </svg>
          <div>
            <p className="lkc-track__mins">
              <span className="lkc-track__n">{etaMinutes}</span> min
            </p>
            <p className="lkc-track__sub">{cur?.label ?? "On the way"}</p>
          </div>
          {rider && (
            <div className="lkc-track__rider">
              <span className="lkc-track__ridername">{rider.name} is delivering</span>
              {rider.onCall && (
                <button type="button" className="lkc-track__call" onClick={rider.onCall} aria-label={`Call ${rider.name}`}>
                  <ShopIcon name="phone" size={18} filled />
                </button>
              )}
            </div>
          )}
        </div>
      )}
      {status !== "ok" && (
        <p className="lkc-track__status" role="status">
          <ShopIcon name={status === "cancelled" ? "close" : "alert"} size={15} strokeWidth={2.4} />
          {statusText ?? (status === "cancelled" ? "Order cancelled" : "Running late")}
        </p>
      )}
      <ol className="lkc-track__list">
        {steps.map((s, i) => {
          const state = status === "cancelled" && i > current ? "skipped" : i < current ? "done" : i === current ? "current" : "todo";
          return (
            <li key={s.id} className="lkc-track__step" data-state={state} aria-current={state === "current" ? "step" : undefined}>
              <span className="lkc-track__dot" aria-hidden="true">
                {state === "done" ? <ShopIcon name="check" size={13} strokeWidth={3} /> : state === "current" ? <span className="lkc-track__pulse" data-still={reduced || undefined} /> : null}
              </span>
              <span className="lkc-track__text">
                <span className="lkc-track__label">
                  {s.label}
                  <span className="lk-sr-only">{state === "done" ? ", done" : state === "current" ? ", current" : state === "skipped" ? ", not reached" : ""}</span>
                </span>
                {s.time && <span className="lkc-track__time">{s.time}</span>}
                {s.detail && state !== "todo" && <span className="lkc-track__detail">{s.detail}</span>}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/* ================================================================== order card */

export type OrderStatus = "placed" | "shipped" | "out" | "delivered" | "cancelled" | "returned" | "return-requested";

const STATUS_TEXT: Record<OrderStatus, string> = {
  placed: "Order placed",
  shipped: "Shipped",
  out: "Out for delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
  returned: "Returned",
  "return-requested": "Return requested",
};

export interface OrderCardProps {
  /** Order number. */
  id: string;
  /** Order status; decides which actions show. */
  status: OrderStatus;
  /** "Delivered on 4 Dec". */
  when: string;
  /** Items in the order (thumbnails). */
  items: Array<Pick<Product, "id" | "title" | "image">>;
  /** Order total. */
  total: Money;
  /** Called when the card is opened. */
  onOpen?: () => void;
  /** Live orders: shows Track and is called by it. */
  onTrack?: () => void;
  /** Delivered orders in the window: shows Return and is called by it. */
  onReturn?: () => void;
  /** Shows Buy again and is called by it. */
  onReorder?: () => void;
  /** Extra class on the root element. */
  className?: string;
}

/** One past or current order: status, date, item photos, total and the actions that fit the status. */
export function OrderCard({ id, status, when, items, total, onOpen, onTrack, onReturn, onReorder, className }: OrderCardProps) {
  const shop = useShop(total.currency);
  const hid = useId();
  const active = status === "placed" || status === "shipped" || status === "out";
  return (
    <article className={cx("lkc-ocard", className)} aria-labelledby={hid}>
      <header className="lkc-ocard__head">
        <span className="lkc-ocard__status" data-status={status}>
          {STATUS_TEXT[status]}
        </span>
        <span className="lkc-ocard__when">{when}</span>
      </header>
      <h3 className="lkc-ocard__title" id={hid}>
        {onOpen ? (
          <button type="button" className="lkc-ocard__link" onClick={onOpen}>
            {items[0]?.title}
            {items.length > 1 && ` and ${items.length - 1} more`}
          </button>
        ) : (
          <>
            {items[0]?.title}
            {items.length > 1 && ` and ${items.length - 1} more`}
          </>
        )}
      </h3>
      <div className="lkc-ocard__row">
        <span className="lkc-ocard__thumbs" aria-hidden="true">
          {items.slice(0, 4).map((it) => (
            <img key={it.id} src={it.image} alt="" loading="lazy" decoding="async" />
          ))}
          {items.length > 4 && <span className="lkc-ocard__more">+{items.length - 4}</span>}
        </span>
        <span className="lkc-ocard__total">
          {shop.format(total)}
          <span className="lk-sr-only">, order {id}</span>
        </span>
      </div>
      <div className="lkc-ocard__actions">
        {active && onTrack && (
          <button type="button" className="lkc-textbtn" onClick={onTrack}>
            Track
          </button>
        )}
        {status === "delivered" && onReturn && (
          <button type="button" className="lkc-textbtn" onClick={onReturn}>
            Return or replace
          </button>
        )}
        {onReorder && (status === "delivered" || status === "cancelled" || status === "returned") && (
          <button type="button" className="lkc-textbtn" onClick={onReorder}>
            <ShopIcon name="refresh" size={14} strokeWidth={2.2} /> Buy again
          </button>
        )}
      </div>
    </article>
  );
}

/* ================================================================== returns */

export interface ReturnItem {
  id: string;
  title: string;
  image: string;
  qty: number;
  price: Money;
  /** Not returnable, with reason ("Return window closed 2 Dec"). */
  locked?: string;
}

export interface ReturnRequestValue {
  items: Record<string, number>;
  reason: string;
  comment: string;
  refund: string;
  pickup: string;
}

export interface ReturnRequestProps {
  /** Items in the order; locked ones say why. */
  items: ReturnItem[];
  /** Return reasons to choose from. */
  reasons: string[];
  /** Refund options ("Original payment method · 5–7 days", "Store wallet · instant"). */
  refundOptions: Array<{ id: string; label: string; detail?: string }>;
  /** How the item is handed back (pickup, drop-off…). */
  pickupOptions: Array<{ id: string; label: string }>;
  /** Called with the items, reason, pickup and refund choice. */
  onSubmit: (v: ReturnRequestValue) => void;
  /** Called when the user cancels. */
  onCancel?: () => void;
  /** Shows progress on the last step. */
  submitting?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

const RSTEPS = ["Items", "Reason", "Refund", "Pickup", "Review"];

/**
 * Return in five short steps: items (with quantity), reason, refund method, pickup
 * time, review. Each step validates before moving on; focus goes to the new step's
 * heading; the step count is spoken ("Step 2 of 5: Reason").
 */
export function ReturnRequest({ items, reasons, refundOptions, pickupOptions, onSubmit, onCancel, submitting, className }: ReturnRequestProps) {
  const shop = useShop(items[0]?.price.currency);
  const [step, setStep] = useState(0);
  const [v, setV] = useState<ReturnRequestValue>({ items: {}, reason: "", comment: "", refund: refundOptions[0]?.id ?? "", pickup: "" });
  const [err, setErr] = useState("");
  const head = useRef<HTMLHeadingElement>(null);
  const id = useId();
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    head.current?.focus({ preventScroll: true });
  }, [step]);
  const chosen = items.filter((i) => (v.items[i.id] ?? 0) > 0);
  const refund = chosen.reduce((s, i) => s + i.price.amount * (v.items[i.id] ?? 0), 0);
  const next = () => {
    const msg =
      step === 0 && !chosen.length ? "Choose at least one item" : step === 1 && !v.reason ? "Choose a reason" : step === 1 && v.reason === "Other" && !v.comment.trim() ? "Tell us what went wrong" : step === 3 && !v.pickup ? "Choose a pickup time" : "";
    setErr(msg);
    if (!msg) setStep((s) => s + 1);
  };
  const radios = (name: string, list: Array<{ id: string; label: string; detail?: string }>, value: string, set: (x: string) => void) => (
    <div className="lkc-ret__options">
      {list.map((o) => (
        <label key={o.id} className="lkc-ret__opt" data-checked={value === o.id || undefined}>
          <input type="radio" name={`${id}-${name}`} checked={value === o.id} onChange={() => (set(o.id), setErr(""))} />
          <span>
            <span className="lkc-ret__optlabel">{o.label}</span>
            {o.detail && <span className="lkc-ret__optdetail">{o.detail}</span>}
          </span>
        </label>
      ))}
    </div>
  );
  let body: ReactNode = null;
  if (step === 0)
    body = (
      <ul className="lkc-ret__items">
        {items.map((it) => {
          const q = v.items[it.id] ?? 0;
          return (
            <li key={it.id} className="lkc-ret__item" data-locked={it.locked ? "" : undefined}>
              <label className="lkc-ret__check">
                <input type="checkbox" checked={q > 0} disabled={!!it.locked} onChange={(e) => (setV((s) => ({ ...s, items: { ...s.items, [it.id]: e.target.checked ? 1 : 0 } })), setErr(""))} />
                <img src={it.image} alt="" loading="lazy" decoding="async" />
                <span className="lkc-ret__itemtext">
                  <span className="lkc-ret__itemtitle">{it.title}</span>
                  <span className="lkc-ret__itemsub">{it.locked ?? `${shop.format(it.price)} · bought ${it.qty}`}</span>
                </span>
              </label>
              {q > 0 && it.qty > 1 && (
                <label className="lkc-ret__qty">
                  <span className="lk-sr-only">Quantity to return of {it.title}</span>
                  <select value={q} onChange={(e) => setV((s) => ({ ...s, items: { ...s.items, [it.id]: +e.target.value } }))}>
                    {Array.from({ length: it.qty }, (_, k) => (
                      <option key={k + 1} value={k + 1}>
                        {k + 1}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </li>
          );
        })}
      </ul>
    );
  if (step === 1)
    body = (
      <>
        {radios("reason", reasons.map((r) => ({ id: r, label: r })), v.reason, (x) => setV((s) => ({ ...s, reason: x })))}
        <label className="lkc-field">
          <span className="lkc-field__label">{v.reason === "Other" ? "What went wrong?" : "Anything else? (optional)"}</span>
          <textarea className="lkc-field__input lkc-ret__comment" rows={3} value={v.comment} onChange={(e) => setV((s) => ({ ...s, comment: e.target.value }))} maxLength={500} />
        </label>
      </>
    );
  if (step === 2) body = radios("refund", refundOptions, v.refund, (x) => setV((s) => ({ ...s, refund: x })));
  if (step === 3) body = radios("pickup", pickupOptions, v.pickup, (x) => setV((s) => ({ ...s, pickup: x })));
  if (step === 4)
    body = (
      <dl className="lkc-ret__review">
        <div>
          <dt>Items</dt>
          <dd>{chosen.map((i) => `${i.title}${(v.items[i.id] ?? 0) > 1 ? ` × ${v.items[i.id]}` : ""}`).join(", ")}</dd>
        </div>
        <div>
          <dt>Reason</dt>
          <dd>
            {v.reason}
            {v.comment && ` — “${v.comment}”`}
          </dd>
        </div>
        <div>
          <dt>Refund</dt>
          <dd>
            {shop.format({ amount: refund, currency: items[0]!.price.currency })} to {refundOptions.find((r) => r.id === v.refund)?.label}
          </dd>
        </div>
        <div>
          <dt>Pickup</dt>
          <dd>{pickupOptions.find((p) => p.id === v.pickup)?.label}</dd>
        </div>
      </dl>
    );
  const titles = ["Which items?", "Why are you returning them?", "How should we refund you?", "When can we pick them up?", "Check and confirm"];
  return (
    <section className={cx("lkc-ret", className)} aria-labelledby={`${id}-h`}>
      <div className="lkc-ret__progress" aria-hidden="true">
        {RSTEPS.map((s, i) => (
          <span key={s} data-on={i <= step || undefined} />
        ))}
      </div>
      <p className="lkc-ret__count">
        Step {step + 1} of {RSTEPS.length}
      </p>
      <h3 className="lkc-ret__title" id={`${id}-h`} ref={head} tabIndex={-1}>
        <span className="lk-sr-only">
          Step {step + 1} of {RSTEPS.length}:{" "}
        </span>
        {titles[step]}
      </h3>
      <div className="lkc-ret__body">{body}</div>
      {err && (
        <p className="lkc-ret__err" role="alert">
          <ShopIcon name="alert" size={14} strokeWidth={2.4} /> {err}
        </p>
      )}
      {chosen.length > 0 && step < 4 && (
        <p className="lkc-ret__refund">
          Refund: <strong>{shop.format({ amount: refund, currency: items[0]!.price.currency })}</strong>
        </p>
      )}
      <div className="lkc-ret__actions">
        {step > 0 ? (
          <Button variant="plain" onClick={() => (setErr(""), setStep((s) => s - 1))}>
            Back
          </Button>
        ) : (
          onCancel && (
            <Button variant="plain" onClick={onCancel}>
              Cancel
            </Button>
          )
        )}
        {step < 4 ? (
          <Button variant="filled" size="lg" onClick={next}>
            Continue
          </Button>
        ) : (
          <Button variant="filled" size="lg" onClick={() => onSubmit(v)} loading={submitting} loadingLabel="Submitting return">
            Request return
          </Button>
        )}
      </div>
    </section>
  );
}
