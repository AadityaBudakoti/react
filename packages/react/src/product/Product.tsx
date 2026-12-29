import { useId, useState, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { springs, type Tone } from "@aadi-ui/core";
import { useControllableState } from "../hooks";
import { useReducedMotion } from "../provider";
import { cx } from "../utils";
import { Button } from "../button/Button";
import { Switch } from "../switch/Switch";
import { SegmentedControl } from "../primitives/SegmentedControl";
import { ProgressRing } from "../shell/progress/Progress";
import { Icon, numberFormat } from "../shell/internal";
import "./product.css";

export interface ChecklistTask {
  id: string;
  title: string;
  description?: ReactNode;
  done?: boolean;
  /** Text of the button that starts it. */
  action?: string;
  onAction?: () => void;
}
export interface OnboardingChecklistProps {
  /** Heading. Default "Get started". */
  title?: string;
  tasks: ChecklistTask[];
  /** Called when a task's circle is pressed. Without it, circles only show progress. */
  onDoneChange?: (id: string, done: boolean) => void;
  /** Shown once everything is done. Default "You're all set". */
  doneMessage?: ReactNode;
  /** Adds a close button. */
  onDismiss?: () => void;
  className?: string;
  style?: CSSProperties;
}

/** First-run checklist: one task open at a time, starting with the first that isn't done. */
export function OnboardingChecklist({ title = "Get started", tasks, onDoneChange, doneMessage = "You’re all set", onDismiss, className, style }: OnboardingChecklistProps) {
  const done = tasks.filter((t) => t.done).length;
  const [picked, setPicked] = useState<string | null | undefined>(undefined);
  const open = picked === undefined ? tasks.find((t) => !t.done)?.id ?? null : picked;
  const reduced = useReducedMotion();
  const id = useId();
  const all = tasks.length > 0 && done === tasks.length;
  return (
    <section className={cx("lk-onb", className)} aria-labelledby={id} style={style}>
      <header>
        <ProgressRing value={done} max={Math.max(1, tasks.length)} label={`${title}: ${done} of ${tasks.length} done`} diameter={40} thickness={4} tone={all ? "green" : "blue"} showValue={false} />
        <div><h2 id={id}>{title}</h2><p aria-live="polite">{all ? doneMessage : `${done} of ${tasks.length} done`}</p></div>
        {onDismiss && <Button size="sm" variant="plain" iconOnly aria-label={`Dismiss ${title}`} onClick={onDismiss}><Icon.close /></Button>}
      </header>
      <ol>
        {tasks.map((t) => {
          const on = open === t.id;
          const more = !!(t.description || t.action);
          return (
            <li key={t.id} data-done={t.done || undefined}>
              <div className="lk-onb__row">
                {onDoneChange ? (
                  <button type="button" role="checkbox" aria-checked={!!t.done} aria-label={t.title} className="lk-onb__tick lk-focusable" onClick={() => { onDoneChange(t.id, !t.done); setPicked(undefined); }}><Tick on={!!t.done} /></button>
                ) : (
                  <span className="lk-onb__tick" role="img" aria-label={t.done ? "Done" : "Not done"}><Tick on={!!t.done} /></span>
                )}
                {more ? <button type="button" className="lk-onb__title lk-focusable" aria-expanded={on} aria-controls={`${id}-${t.id}`} onClick={() => setPicked(on ? null : t.id)}><span>{t.title}</span><span className="lk-onb__chev" data-on={on || undefined} aria-hidden="true"><Icon.chevronDown /></span></button> : <span className="lk-onb__title">{t.title}</span>}
              </div>
              <AnimatePresence initial={false}>
                {on && more && (
                  <motion.div id={`${id}-${t.id}`} className="lk-onb__more" initial={reduced ? false : { height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={reduced ? undefined : { height: 0, opacity: 0 }} transition={{ type: "spring", ...springs.surface }}>
                    <div>{t.description && <p>{t.description}</p>}{t.action && !t.done && <Button size="sm" variant="tinted" magnetic={false} onClick={t.onAction}>{t.action}</Button>}</div>
                  </motion.div>
                )}
              </AnimatePresence>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
const Tick = ({ on }: { on: boolean }) => <svg viewBox="0 0 24 24" width="24" height="24" data-on={on || undefined} aria-hidden="true"><circle cx="12" cy="12" r="10" /><path d="M7.5 12.4l3 3 6-6.4" pathLength={1} /></svg>;

export interface PricingPlan {
  id: string;
  name: string;
  /** One line on who it is for. */
  description?: string;
  /** Price per month when billed monthly. null shows `contactLabel`. */
  monthly: number | null;
  /** Price per month when billed yearly. */
  yearly?: number | null;
  /** What you get. `included: false` shows it struck out for this plan. */
  features: (string | { text: string; included: boolean })[];
  /** Button text. Default "Choose {name}". */
  action?: string;
  /** Mark one plan ("Most chosen"). Use it only if it's true. */
  badge?: string;
  /** The plan this person is on. */
  current?: boolean;
}
export interface PricingTableProps {
  plans: PricingPlan[];
  /** ISO currency code. Default "INR". */
  currency?: string;
  locale?: string;
  /** Billing period (controlled). */
  period?: "monthly" | "yearly";
  /** Default "monthly". */
  defaultPeriod?: "monthly" | "yearly";
  onPeriodChange?: (period: "monthly" | "yearly") => void;
  /** Called with the chosen plan and period. */
  onSelect: (planId: string, period: "monthly" | "yearly") => void;
  /** Small print under the prices, such as tax ("Prices include 18% GST"). */
  note?: ReactNode;
  /** Shown instead of a price when it is null. Default "Talk to us". */
  contactLabel?: string;
  className?: string;
  style?: CSSProperties;
}

/** Plans side by side. Yearly prices always say what is actually charged, not only the monthly equivalent. */
export function PricingTable({ plans, currency = "INR", locale, period: p, defaultPeriod = "monthly", onPeriodChange, onSelect, note, contactLabel = "Talk to us", className, style }: PricingTableProps) {
  const [period, setPeriod] = useControllableState(p, defaultPeriod, onPeriodChange, "PricingTable");
  const money = (n: number) => numberFormat(locale, { style: "currency", currency, minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 }).format(n);
  const both = plans.some((x) => x.yearly != null && x.monthly != null);
  const save = Math.max(0, ...plans.map((x) => (x.monthly && x.yearly != null ? Math.round((1 - x.yearly / x.monthly) * 100) : 0)));
  return (
    <div className={cx("lk-pricing", className)} style={style}>
      {both && <div className="lk-pricing__period"><SegmentedControl aria-label="Billing period" value={period} onValueChange={setPeriod} options={[{ value: "monthly", label: "Monthly" }, { value: "yearly", label: "Yearly" }]} />{save > 0 && <span>Up to {numberFormat(locale, { style: "percent" }).format(save / 100)} less yearly</span>}</div>}
      <ul className="lk-pricing__plans">
        {plans.map((x) => {
          const yr = period === "yearly" && x.yearly != null;
          const price = yr ? x.yearly! : x.monthly;
          return (
            <li key={x.id} data-mark={x.badge ? true : undefined}>
              <div className="lk-pricing__top"><h3>{x.name}</h3>{x.badge && <span>{x.badge}</span>}</div>
              {x.description && <p className="lk-pricing__desc">{x.description}</p>}
              <p className="lk-pricing__price" aria-live="polite">{price === null ? <b>{contactLabel}</b> : <><b>{money(price)}</b>{price > 0 && <span> / month</span>}</>}</p>
              <p className="lk-pricing__bill">{price === null ? "Priced for your team" : price === 0 ? "Free" : yr ? `${money(price * 12)} billed once a year` : "Billed every month"}</p>
              <Button block size="lg" variant={x.badge ? "filled" : "tinted"} disabled={x.current} onClick={() => onSelect(x.id, period)}>{x.current ? "Your plan" : x.action ?? `Choose ${x.name}`}</Button>
              <ul className="lk-pricing__feat">
                {x.features.map((f, i) => {
                  const o = typeof f === "string" ? { text: f, included: true } : f;
                  return <li key={i} data-off={!o.included || undefined}><span aria-hidden="true">{o.included ? <Icon.check /> : <Icon.minus />}</span>{!o.included && <span className="lk-sr-only">Not included: </span>}{o.text}</li>;
                })}
              </ul>
            </li>
          );
        })}
      </ul>
      {note && <p className="lk-pricing__note">{note}</p>}
    </div>
  );
}

export interface CookieCategory {
  id: string;
  label: string;
  description: string;
  /** Always on: the site can't work without it. */
  required?: boolean;
}
export interface CookieBannerProps {
  /** Whether it shows. */
  open: boolean;
  /** Called with the ids allowed. Required ones are always in the list. Store it, then close the banner. */
  onDecide: (allowed: string[]) => void;
  categories: CookieCategory[];
  /** Default "Cookies on this site". */
  title?: string;
  /** What they are for, in plain words, and a link to the policy. */
  children: ReactNode;
  /** "fixed" at the bottom of the screen (default) or "static" in the page. */
  position?: "fixed" | "static";
  tone?: Tone;
  className?: string;
}

/** Cookie choices without tricks: reject is as easy as accept, and nothing optional starts switched on. */
export function CookieBanner({ open, onDecide, categories, title = "Cookies on this site", children, position = "fixed", tone = "blue", className }: CookieBannerProps) {
  const [detail, setDetail] = useState(false);
  const [on, setOn] = useState<Record<string, boolean>>({});
  const reduced = useReducedMotion();
  const id = useId();
  const need = categories.filter((c) => c.required).map((c) => c.id);
  return (
    <AnimatePresence>
      {open && (
        <motion.section role="region" aria-labelledby={id} className={cx("lk-cookie lk-glass", className)} data-position={position} initial={reduced ? { opacity: 0 } : { opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} exit={reduced ? { opacity: 0 } : { opacity: 0, y: 40 }} transition={reduced ? { duration: 0 } : { type: "spring", ...springs.surface }}>
          <h2 id={id}>{title}</h2>
          <div className="lk-cookie__text">{children}</div>
          {detail && (
            <ul>
              {categories.map((c) => (
                <li key={c.id}>
                  <div><b>{c.label}</b><p>{c.description}</p></div>
                  {c.required ? <span className="lk-cookie__need">Always on</span> : <Switch checked={!!on[c.id]} onCheckedChange={(v) => setOn((o) => ({ ...o, [c.id]: v }))} aria-label={c.label} />}
                </li>
              ))}
            </ul>
          )}
          <div className="lk-cookie__btns">
            {detail ? <Button tone={tone} magnetic={false} onClick={() => onDecide([...need, ...categories.filter((c) => !c.required && on[c.id]).map((c) => c.id)])}>Save choices</Button> : <Button variant="plain" tone={tone} onClick={() => setDetail(true)}>Choose</Button>}
            <span style={{ flex: 1 }} />
            <Button variant="tinted" tone={tone} magnetic={false} onClick={() => onDecide(need)}>Reject all</Button>
            <Button variant="tinted" tone={tone} magnetic={false} onClick={() => onDecide(categories.map((c) => c.id))}>Accept all</Button>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
