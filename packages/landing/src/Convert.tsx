import { useId, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from "react";
import { cx, useNow } from "@aadi-ui/react";
import { CheckIcon, MinusIcon } from "@aadi-ui/icons";
import { ActionLink, type LandingAction } from "./shared";
import { cleanEmail, emailTypo, priceFor, timeLeft, type PriceTier } from "./rules";
import "./landing.css";

export interface PlanCompareProps {
  plans: { id: string; name: string; /** Price as it reads ("₹499 a month"). */ price?: string; action?: LandingAction }[];
  groups: {
    name: string;
    rows: {
      label: string;
      /** A plain explanation under the label. */
      hint?: string;
      /** Per plan id: true, false, or words ("Up to 50"). Missing means no. */
      values: Record<string, boolean | string | undefined>;
    }[];
  }[];
  /** Names the table ("Compare plans"). */
  label: string;
  /** Plan shown first on phones. Default the first. */
  defaultPlan?: string;
  /** Words, to translate them. */
  labels?: Partial<{ yes: string; no: string; choose: string; feature: string }>;
  className?: string;
}
/** Every plan side by side. On a phone it shows one plan at a time instead of scrolling sideways. */
export function PlanCompare({ plans, groups, label, defaultPlan, labels, className }: PlanCompareProps) {
  const T = { yes: "Included", no: "Not included", choose: "Plan to show", feature: "Feature", ...labels };
  const [pick, setPick] = useState(defaultPlan ?? plans[0]?.id ?? ""), id = useId();
  const cell = (v: boolean | string | undefined) => (typeof v === "string" && v ? v : v ? <><CheckIcon size={18} weight="bold" /><span className="lk-sr-only">{T.yes}</span></> : <><MinusIcon size={16} /><span className="lk-sr-only">{T.no}</span></>);
  return (
    <div className={cx("lkl-compare", className)} style={{ "--_n": plans.length } as CSSProperties}>
      <div className="lkl-compare__pick"><label htmlFor={id}>{T.choose}</label><select id={id} value={pick} onChange={(e) => setPick(e.target.value)}>{plans.map((p) => <option key={p.id} value={p.id}>{p.name}{p.price ? `, ${p.price}` : ""}</option>)}</select></div>
      <table>
        <caption className="lk-sr-only">{label}</caption>
        <thead><tr><th scope="col"><span className="lk-sr-only">{T.feature}</span></th>{plans.map((p) => <th key={p.id} scope="col" data-other={p.id !== pick || undefined}><b>{p.name}</b>{p.price && <span>{p.price}</span>}{p.action && <ActionLink action={p.action} look="tinted" size="md" />}</th>)}</tr></thead>
        {groups.map((g) => <tbody key={g.name}><tr className="lkl-compare__group"><th scope="rowgroup">{g.name}</th>{plans.map((p) => <td key={p.id} data-other={p.id !== pick || undefined} />)}</tr>{g.rows.map((r) => <tr key={r.label}><th scope="row">{r.label}{r.hint && <small>{r.hint}</small>}</th>{plans.map((p) => <td key={p.id} data-other={p.id !== pick || undefined} data-no={!r.values[p.id] || undefined}>{cell(r.values[p.id])}</td>)}</tr>)}</tbody>)}
      </table>
    </div>
  );
}

export interface PriceEstimatorProps {
  /** Question over the slider ("How many students?"). */
  label: string;
  /** Prices by quantity. End with `upTo: null` to allow any number. */
  tiers: PriceTier[];
  /** "graduated" (default): each unit at its own tier's price. "volume": all units at one price. */
  mode?: "graduated" | "volume";
  /** Unit in words, one and many. */
  unit: { one: string; many: string };
  /** What the price is for ("a month"). */
  per?: string;
  min?: number;
  /** Highest on the slider; a bigger number can still be typed. Default 500. */
  max?: number;
  step?: number;
  defaultValue?: number;
  onValueChange?: (quantity: number, total: number | null) => void;
  /** ISO currency code. Default "INR". */
  currency?: string;
  locale?: string;
  /** Tax and other small print ("18% GST is added"). */
  note?: ReactNode;
  /** Shown past the last tier. */
  beyond?: { text: string; action?: LandingAction };
  action?: LandingAction;
  /** Words, to translate them. */
  labels?: Partial<{ working: string; exact: string }>;
  className?: string;
}
/** What it would cost for a given size, with the sum shown so nobody has to trust it. */
export function PriceEstimator({ label, tiers, mode = "graduated", unit, per, min = 1, max = 500, step = 1, defaultValue, onValueChange, currency = "INR", locale = "en-IN", note, beyond = { text: "Talk to us for a price" }, action, labels, className }: PriceEstimatorProps) {
  const id = useId(), [text, setText] = useState(String(defaultValue ?? min));
  const n = Math.max(0, Math.min(1e7, Math.floor(Number(text)) || 0)), r = priceFor(n, tiers, mode);
  const num = (x: number) => new Intl.NumberFormat(locale).format(x), money = (x: number) => new Intl.NumberFormat(locale, { style: "currency", currency, minimumFractionDigits: x % 1 ? 2 : 0, maximumFractionDigits: 2 }).format(x);
  const set = (v: string) => { setText(v); const q = Math.max(0, Math.min(1e7, Math.floor(Number(v)) || 0)); onValueChange?.(q, priceFor(q, tiers, mode)?.total ?? null); };
  const units = (x: number) => `${num(x)} ${x === 1 ? unit.one : unit.many}`, pos = ((Math.max(min, Math.min(max, n)) - min) / Math.max(1, max - min)) * 100;
  return (
    <div className={cx("lkl-price", className)}>
      <div className="lkl-price__ask"><label htmlFor={`${id}-n`}>{label}</label><input id={`${id}-n`} inputMode="numeric" value={text} onChange={(e) => set(e.target.value.normalize("NFKC").replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x966)).replace(/\D/g, "").slice(0, 7))} onBlur={() => { if (n < min) set(String(min)); }} /></div>
      <input type="range" aria-label={label} aria-valuetext={units(n)} min={min} max={max} step={step} value={Math.max(min, Math.min(max, n))} style={{ "--_p": `${pos}%` } as CSSProperties} onChange={(e) => set(e.target.value)} />
      <div className="lkl-price__sum" role="status">{r ? <p><b>{money(r.total)}</b>{per && <span> {per}</span>}</p> : <p className="lkl-price__beyond">{beyond.text}</p>}</div>
      {r && r.lines.length > 0 && <details><summary>{labels?.working ?? "How it adds up"}</summary><ul>{r.lines.map((l) => <li key={l.from}><span>{units(l.units)} × {money(l.each)}</span><span>{money(l.total)}</span></li>)}</ul></details>}
      {note && <p className="lkl-small">{note}</p>}
      {r ? action && <ActionLink action={action} /> : beyond.action && <ActionLink action={beyond.action} />}
    </div>
  );
}

export interface SignupFormProps {
  /** Saves the address. Resolve "already" if it was on the list. Throw to say it didn't go through. */
  onSubmit: (email: string) => Promise<void | "already">;
  /** Button text. Default "Sign up". */
  button?: string;
  /** Label of the field. Default "Email". */
  label?: string;
  /** Show the label. Off, it's still there for screen readers. Default false. */
  showLabel?: boolean;
  /** A box to tick first, e.g. agreeing to emails. Starts unticked. */
  consent?: ReactNode;
  /** Small print ("One email when we open. Nothing else."). */
  note?: ReactNode;
  /** Words, to translate them. */
  labels?: Partial<typeof SIGN>;
  className?: string;
}
const SIGN = { placeholder: "you@example.com", done: "You’re on the list. Look for an email from us.", already: "You’re already on the list.", bad: "Enter an email address like asha@example.com", failed: "That didn’t go through. Try again.", agree: "Tick the box to carry on", typo: "Did you mean {email}?", use: "Use it", sending: "Sending" };
/** One field and one button: spots typing slips, says when someone is already on the list, and keeps the address if sending fails. */
export function SignupForm({ onSubmit, button = "Sign up", label = "Email", showLabel, consent, note, labels, className }: SignupFormProps) {
  const T = { ...SIGN, ...labels }, id = useId();
  const [v, setV] = useState(""), [ok, setOk] = useState(false), [state, setState] = useState<"idle" | "busy" | "done" | "already" | "bad" | "failed" | "agree">("idle"), [typo, setTypo] = useState<string | null>(null);
  const busy = useRef(false), trap = useRef<HTMLInputElement>(null), field = useRef<HTMLInputElement>(null), out = useRef<HTMLParagraphElement>(null);
  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (busy.current) return;
    const mail = cleanEmail(v);
    if (!mail) { setState("bad"); field.current?.focus(); return; }
    if (consent && !ok) { setState("agree"); document.getElementById(`${id}-c`)?.focus(); return; }
    busy.current = true; setState("busy"); setTypo(null);
    const end = (s: "done" | "already") => { setState(s); requestAnimationFrame(() => out.current?.focus()); };
    // A box people can't see. Whoever fills it in isn't a person, and gets no hint.
    try { if (trap.current?.value) end("done"); else end((await onSubmit(mail)) === "already" ? "already" : "done"); } catch { setState("failed"); } finally { busy.current = false; }
  };
  if (state === "done" || state === "already") return <p ref={out} tabIndex={-1} role="status" className={cx("lkl-signup__done", className)}><CheckIcon size={20} weight="bold" />{T[state]}</p>;
  const err = state === "bad" || state === "failed" || state === "agree" ? T[state] : "";
  return (
    <form className={cx("lkl-signup", className)} noValidate onSubmit={send}>
      <label htmlFor={id} className={showLabel ? undefined : "lk-sr-only"}>{label}</label>
      <div className="lkl-signup__row"><input ref={field} id={id} type="email" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false} placeholder={T.placeholder} value={v} aria-invalid={state === "bad" || undefined} aria-describedby={`${id}-e`} onChange={(e) => { setV(e.target.value); if (state !== "idle") setState("idle"); setTypo(null); }} onBlur={() => { const m = cleanEmail(v); setTypo(m && emailTypo(m)); }} /><button type="submit" className="lkl-btn" data-look="filled" data-size="lg" aria-disabled={state === "busy" || undefined}>{state === "busy" ? T.sending : button}</button></div>
      <input ref={trap} className="lkl-signup__trap" type="text" name="company_fax" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <div role="status">{typo && <p className="lkl-signup__typo">{T.typo.split("{email}").flatMap((x, i) => (i ? [<b key={i}>{typo}</b>, x] : [x]))} <button type="button" onClick={() => { setV(typo); setTypo(null); field.current?.focus(); }}>{T.use}</button></p>}</div>
      <p id={`${id}-e`} role="alert" className="lkl-signup__err">{err}</p>
      {consent && <label className="lkl-signup__ok"><input id={`${id}-c`} type="checkbox" checked={ok} onChange={(e) => { setOk(e.target.checked); setState("idle"); }} /><span>{consent}</span></label>}
      {note && <p className="lkl-small">{note}</p>}
    </form>
  );
}

export interface CountdownProps {
  /** The real moment, with its time zone ("2027-01-26T10:00:00+05:30"). It's the same for everyone and can't restart. */
  to: string | number | Date;
  /** What happens then ("Bookings open"). */
  label: string;
  /** Shown once it has passed. */
  children?: ReactNode;
  /** Show seconds. Default false: they rush people and rarely help. */
  seconds?: boolean;
  locale?: string;
  /** Time zone the date is written in. Default "Asia/Kolkata". */
  timeZone?: string;
  /** Words, to translate them: one and many. */
  units?: Partial<Record<"days" | "hours" | "minutes" | "seconds", [string, string]>>;
  /** Current time in ms, for tests and previews. */
  now?: number;
  className?: string;
}
const UNITS = { days: ["day", "days"], hours: ["hour", "hours"], minutes: ["minute", "minutes"], seconds: ["second", "seconds"] } as const;
/** Time left until a real date, with the date itself written out. */
export function Countdown({ to, label, children, seconds, locale = "en-IN", timeZone = "Asia/Kolkata", units, now, className }: CountdownProps) {
  const at = new Date(to).getTime(), tick = useNow(1000, now === undefined), n = now ?? tick, left = n === null ? undefined : timeLeft(at, n);
  if (!Number.isFinite(at)) return null;
  const when = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit", timeZone, timeZoneName: "short" }).format(at);
  if (left === null) return <div className={cx("lkl-count", className)} data-over="">{children ?? <p>{label}</p>}</div>;
  const parts = (["days", "hours", "minutes", "seconds"] as const).filter((k) => k !== "seconds" || seconds), word = (k: (typeof parts)[number], x: number) => (units?.[k] ?? UNITS[k])[x === 1 ? 0 : 1];
  return (
    <div className={cx("lkl-count", className)}>
      <p>{label}</p>
      <div role="timer" aria-label={left ? parts.map((k) => `${left[k]} ${word(k, left[k])}`).join(", ") : when}><div aria-hidden="true">{parts.map((k) => <span key={k}><b>{left ? new Intl.NumberFormat(locale, { minimumIntegerDigits: k === "days" ? 1 : 2 }).format(left[k]) : "–"}</b><small>{word(k, left ? left[k] : 2)}</small></span>)}</div></div>
      <time dateTime={new Date(at).toISOString()}>{when}</time>
    </div>
  );
}
