import { useId, useState } from "react";
import type { ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Button, cx, useReducedMotion } from "@aadi-ui/react";
import { useShop } from "./money";
import type { Market, Money } from "./money";
import { ShopIcon } from "./icons";
import type { ShopIconName } from "./icons";
import "./payment.css";

/* ================================================================== model */

export type PaymentKind = "upi" | "card" | "savedCard" | "netbanking" | "wallet" | "cod" | "paypal" | "applepay" | "googlepay" | "sepa" | "ideal" | "paylater";

export interface PaymentMethod {
  id: string;
  kind: PaymentKind;
  label: string;
  /** Secondary line ("Visa •••• 4242 · Expires 08/28"). */
  detail?: string;
  /** Extra charge (e.g. cash-on-delivery fee). */
  fee?: Money;
  /** Unavailable, with the reason ("Not available for orders above ₹10,000"). */
  unavailable?: string;
  /** Offer line ("5% cashback with UPI"). */
  offer?: string;
}

const KIND_ICON: Record<PaymentKind, ShopIconName> = {
  upi: "upi",
  card: "card",
  savedCard: "card",
  netbanking: "bank",
  wallet: "wallet",
  cod: "cash",
  paypal: "wallet",
  applepay: "wallet",
  googlepay: "wallet",
  sepa: "bank",
  ideal: "bank",
  paylater: "clock",
};

/** Sensible defaults per market. Names only, no brand marks. */
export function defaultPaymentMethods(market: Market, codFee?: Money): PaymentMethod[] {
  if (market === "IN")
    return [
      { id: "upi", kind: "upi", label: "UPI", detail: "Pay with any UPI app or UPI ID", offer: "Most used" },
      { id: "card", kind: "card", label: "Credit or debit card", detail: "Visa, Mastercard, RuPay" },
      { id: "nb", kind: "netbanking", label: "Net banking", detail: "All major banks" },
      { id: "cod", kind: "cod", label: "Cash on delivery", detail: "Pay in cash or UPI at your door", fee: codFee },
    ];
  if (market === "US")
    return [
      { id: "card", kind: "card", label: "Credit or debit card" },
      { id: "applepay", kind: "applepay", label: "Apple Pay" },
      { id: "paypal", kind: "paypal", label: "PayPal" },
      { id: "later", kind: "paylater", label: "Pay in 4", detail: "4 interest-free payments" },
    ];
  return [
    { id: "card", kind: "card", label: "Credit or debit card" },
    { id: "sepa", kind: "sepa", label: "SEPA bank transfer" },
    { id: "ideal", kind: "ideal", label: "iDEAL", detail: "Netherlands" },
    { id: "paypal", kind: "paypal", label: "PayPal" },
    { id: "later", kind: "paylater", label: "Pay later", detail: "Pay within 30 days" },
  ];
}

/* ================================================================== picker */

export interface PaymentMethodPickerProps {
  /** Methods to offer (see `defaultPaymentMethods(market)`). */
  methods: PaymentMethod[];
  /** Id of the chosen method, or null. */
  value: string | null;
  /** Called with the id of the method the user picks. */
  onValueChange?: (id: string) => void;
  /**
   * Old name for `onValueChange`; still works.
   * @deprecated Use `onValueChange`.
   */
  onChange?: (id: string) => void;
  /** Details for the selected method (a UPI field, a card form, a bank list…). */
  renderDetails?: (m: PaymentMethod) => ReactNode;
  /** Group name. Default "Payment method". */
  legend?: string;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Payment options as radio cards; the chosen one opens its details underneath.
 * Unavailable methods stay listed (disabled) with the reason, fees are shown up
 * front, and offers are labelled.
 */
export function PaymentMethodPicker({ methods, value, onValueChange, onChange: onChangeDeprecated, renderDetails, legend = "Payment method", className }: PaymentMethodPickerProps) {
  const onChange = onValueChange ?? onChangeDeprecated ?? (() => {});
  const shop = useShop();
  const reduced = useReducedMotion();
  const name = useId();
  return (
    <fieldset className={cx("lkc-pay", className)}>
      <legend className="lkc-pay__legend">{legend}</legend>
      {methods.map((m) => {
        const checked = value === m.id;
        const descId = `${name}-${m.id}`;
        const details = checked && renderDetails ? renderDetails(m) : null;
        return (
          <div key={m.id} className="lkc-pm" data-checked={checked || undefined} data-unavailable={m.unavailable ? "" : undefined}>
            <label className="lkc-pm__row">
              <input type="radio" name={name} value={m.id} checked={checked} disabled={!!m.unavailable} onChange={() => onChange(m.id)} aria-describedby={descId} className="lkc-pm__radio" />
              <span className="lkc-pm__icon" aria-hidden="true">
                <ShopIcon name={KIND_ICON[m.kind]} size={20} />
              </span>
              <span className="lkc-pm__text">
                <span className="lkc-pm__label">
                  {m.label}
                  {m.offer && <span className="lkc-pm__offer">{m.offer}</span>}
                </span>
                <span className="lkc-pm__detail" id={descId}>
                  {[m.detail, m.fee && m.fee.amount > 0 ? `${shop.format(m.fee)} fee` : null, m.unavailable].filter(Boolean).join(" · ")}
                </span>
              </span>
            </label>
            <AnimatePresence initial={false}>
              {details && (
                <motion.div
                  key="d"
                  className="lkc-pm__details"
                  initial={reduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
                  animate={reduced ? { opacity: 1 } : { height: "auto", opacity: 1 }}
                  exit={reduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
                  transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
                >
                  <div className="lkc-pm__inner">{details}</div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </fieldset>
  );
}

/* ================================================================== UPI */

export const UPI_PATTERN = /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z][a-zA-Z0-9]{1,63}$/;

export interface UpiFieldProps {
  /** UPI ID (controlled). */
  value: string;
  /** Called with the new UPI ID on every keystroke. */
  onValueChange?: (v: string) => void;
  /**
   * Old name for `onValueChange`; still works.
   * @deprecated Use `onValueChange`.
   */
  onChange?: (v: string) => void;
  /** Called with the ID when the user taps Verify; set `verified` when it checks out. */
  onVerify?: (id: string) => void;
  /** Shows progress on Verify. */
  verifying?: boolean;
  /** Name returned by the bank ("Aaditya B."). */
  verifiedName?: string;
  /** Error message under the field. */
  error?: string;
  /** Apps to offer as one-tap options (names only). */
  apps?: string[];
  /** Shows UPI app buttons; called with the app chosen. */
  onApp?: (app: string) => void;
  /** Extra class on the root element. */
  className?: string;
}

/** UPI ID with format check and Verify, or pay with an app. */
export function UpiField({ value, onValueChange, onChange: onChangeDeprecated, onVerify, verifying, verifiedName, error, apps, onApp, className }: UpiFieldProps) {
  const onChange = onValueChange ?? onChangeDeprecated ?? (() => {});
  const id = useId();
  const [touched, setTouched] = useState(false);
  const fmtErr = touched && value && !UPI_PATTERN.test(value) ? "Enter a UPI ID like name@bank" : "";
  const err = error || fmtErr;
  return (
    <div className={cx("lkc-upi", className)}>
      {apps && apps.length > 0 && (
        <div className="lkc-upi__apps" role="group" aria-label="Pay with a UPI app">
          {apps.map((a) => (
            <button key={a} type="button" className="lkc-upi__app" onClick={() => onApp?.(a)}>
              <span className="lkc-upi__appicon" aria-hidden="true">
                {a.slice(0, 1)}
              </span>
              {a}
            </button>
          ))}
        </div>
      )}
      <div className="lkc-field">
        <label htmlFor={id} className="lkc-field__label">
          UPI ID
        </label>
        <div className="lkc-upi__row">
          <input
            id={id}
            className="lkc-field__input"
            value={value}
            onChange={(e) => onChange(e.target.value.trim())}
            onBlur={() => setTouched(true)}
            placeholder="name@bank"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            inputMode="email"
            aria-invalid={err ? true : undefined}
            aria-describedby={err ? `${id}-e` : verifiedName ? `${id}-v` : undefined}
          />
          {onVerify && (
            <Button
              variant="tinted"
              size="md"
              loading={verifying}
              loadingLabel="Verifying UPI ID"
              onClick={() => {
                setTouched(true);
                if (UPI_PATTERN.test(value)) onVerify(value);
              }}
            >
              Verify
            </Button>
          )}
        </div>
        {err ? (
          <span id={`${id}-e`} className="lkc-field__error" role="alert">
            <ShopIcon name="alert" size={13} strokeWidth={2.4} /> {err}
          </span>
        ) : verifiedName ? (
          <span id={`${id}-v`} className="lkc-field__ok" role="status">
            <ShopIcon name="check" size={13} strokeWidth={2.6} /> Verified: {verifiedName}
          </span>
        ) : null}
      </div>
    </div>
  );
}

/* ================================================================== card */

export type CardBrand = "visa" | "mastercard" | "amex" | "rupay" | "discover" | "unknown";

/** Brand from the first digits (enough for formatting and the CVC length). */
export function cardBrand(num: string): CardBrand {
  const n = num.replace(/\D/g, "");
  if (/^4/.test(n)) return "visa";
  if (/^(5[1-5]|2[2-7])/.test(n)) return "mastercard";
  if (/^3[47]/.test(n)) return "amex";
  if (/^(60|65|81|82|508|353|356)/.test(n)) return "rupay";
  if (/^6011|^64[4-9]/.test(n)) return "discover";
  return "unknown";
}

/** Luhn checksum. */
export function luhnValid(num: string): boolean {
  const n = num.replace(/\D/g, "");
  if (n.length < 12) return false;
  let sum = 0;
  for (let i = 0; i < n.length; i++) {
    let d = +n[n.length - 1 - i]!;
    if (i % 2) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return sum % 10 === 0;
}

/** "4242 4242 4242 4242"; Amex as 4-6-5. */
export function formatCardNumber(num: string): string {
  const n = num.replace(/\D/g, "").slice(0, 19);
  if (cardBrand(n) === "amex") return [n.slice(0, 4), n.slice(4, 10), n.slice(10, 15)].filter(Boolean).join(" ");
  return n.replace(/(.{4})/g, "$1 ").trim();
}

export interface CardDetails {
  number: string;
  expiry: string;
  cvc: string;
  name: string;
  save: boolean;
}

export interface CardFormProps {
  /** Card details (controlled). Pass them to your payment provider's fields in production. */
  value: CardDetails;
  /** Called with the updated card details on every edit. */
  onValueChange?: (v: CardDetails) => void;
  /**
   * Old name for `onValueChange`; still works.
   * @deprecated Use `onValueChange`.
   */
  onChange?: (v: CardDetails) => void;
  /** Show errors (after a submit attempt). */
  showErrors?: boolean;
  /** "Save this card for faster checkout" (tokenised by your payment provider). */
  allowSave?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

/** Validation for a card form; returns field → message. */
export function cardErrors(v: CardDetails, now = new Date()): Partial<Record<keyof CardDetails, string>> {
  const e: Partial<Record<keyof CardDetails, string>> = {};
  if (!luhnValid(v.number)) e.number = "Enter a valid card number";
  const m = /^(\d{2})\s*\/\s*(\d{2})$/.exec(v.expiry);
  if (!m) e.expiry = "Use MM/YY";
  else {
    const mm = +m[1]!;
    const yy = 2000 + +m[2]!;
    const end = new Date(yy, mm, 1);
    if (mm < 1 || mm > 12) e.expiry = "Month must be 01–12";
    else if (end <= now) e.expiry = "This card has expired";
  }
  const len = cardBrand(v.number) === "amex" ? 4 : 3;
  if (!new RegExp(`^\\d{${len}}$`).test(v.cvc)) e.cvc = `${len} digits`;
  if (!v.name.trim()) e.name = "Name on card is required";
  return e;
}

/**
 * Card number (grouped as you type, brand shown), expiry MM/YY, CVC (3 or 4 by
 * brand), name. Real cc-* autocomplete tokens so the browser/password manager can
 * fill it. Your payment provider should tokenise these; this form never stores them.
 */
export function CardForm({ value, onValueChange, onChange: onChangeDeprecated, showErrors, allowSave = true, className }: CardFormProps) {
  const onChange = onValueChange ?? onChangeDeprecated ?? (() => {});
  const id = useId();
  const brand = cardBrand(value.number);
  const errs = showErrors ? cardErrors(value) : {};
  const set = <K extends keyof CardDetails>(k: K, v: CardDetails[K]) => onChange({ ...value, [k]: v });
  const field = (k: keyof CardDetails, label: string, input: ReactNode, half?: boolean) => (
    <div className="lkc-field" data-half={half || undefined} data-error={errs[k] ? "" : undefined}>
      <label htmlFor={`${id}-${k}`} className="lkc-field__label">
        {label}
      </label>
      {input}
      {errs[k] && (
        <span id={`${id}-${k}-e`} className="lkc-field__error">
          <ShopIcon name="alert" size={13} strokeWidth={2.4} /> {errs[k]}
        </span>
      )}
    </div>
  );
  const aria = (k: keyof CardDetails) => ({ "aria-invalid": errs[k] ? true : undefined, "aria-describedby": errs[k] ? `${id}-${k}-e` : undefined });
  return (
    <div className={cx("lkc-cardform", className)}>
      {field(
        "number",
        "Card number",
        <div className="lkc-cardform__num">
          <input id={`${id}-number`} name="cardnumber" className="lkc-field__input" inputMode="numeric" autoComplete="cc-number" value={formatCardNumber(value.number)} onChange={(e) => set("number", e.target.value.replace(/\D/g, ""))} placeholder="1234 5678 9012 3456" {...aria("number")} />
          {brand !== "unknown" && <span className="lkc-cardform__brand">{brand === "rupay" ? "RuPay" : brand[0]!.toUpperCase() + brand.slice(1)}</span>}
        </div>,
      )}
      <div className="lkc-cardform__row">
        {field(
          "expiry",
          "Expiry (MM/YY)",
          <input
            id={`${id}-expiry`}
            name="exp-date"
            className="lkc-field__input"
            inputMode="numeric"
            autoComplete="cc-exp"
            placeholder="MM/YY"
            value={value.expiry}
            onChange={(e) => {
              const d = e.target.value.replace(/\D/g, "").slice(0, 4);
              set("expiry", d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d);
            }}
            {...aria("expiry")}
          />,
          true,
        )}
        {field(
          "cvc",
          brand === "amex" ? "CID" : "CVV",
          <input id={`${id}-cvc`} name="cvc" className="lkc-field__input" inputMode="numeric" autoComplete="cc-csc" type="password" maxLength={brand === "amex" ? 4 : 3} value={value.cvc} onChange={(e) => set("cvc", e.target.value.replace(/\D/g, ""))} {...aria("cvc")} />,
          true,
        )}
      </div>
      {field("name", "Name on card", <input id={`${id}-name`} name="ccname" className="lkc-field__input" autoComplete="cc-name" value={value.name} onChange={(e) => set("name", e.target.value)} {...aria("name")} />)}
      {allowSave && (
        <label className="lkc-cardform__save">
          <input type="checkbox" checked={value.save} onChange={(e) => set("save", e.target.checked)} />
          Save this card securely for next time
        </label>
      )}
      <p className="lkc-cardform__secure">
        <ShopIcon name="lock" size={13} strokeWidth={2.2} /> Card details are encrypted and sent straight to the payment provider.
      </p>
    </div>
  );
}
