import { useEffect, useId, useRef, useState } from "react";
import { cx, useControllableState, useIsoLayoutEffect, useNow } from "@aadi-ui/react";
import { CheckIcon, EyeIcon, EyeOffIcon, LockIcon, WarningIcon } from "@aadi-ui/icons";
import { useHealth, type HealthText } from "./lang";
import { abhaText, readAbha, toMs, type HealthDate } from "./rules";
import "./health.css";

export interface ShareKind {
  id: string;
  name: HealthText;
  /** How many there are. */
  count?: number;
  /** Mental health, HIV, reproductive health and the like: listed apart, never ticked. */
  sensitive?: boolean;
}
export type ShareLength = "oneDay" | "oneWeek" | "oneMonth" | "threeMonths";
const HOURS: Record<ShareLength, number> = { oneDay: 24, oneWeek: 168, oneMonth: 720, threeMonths: 2160 };
export interface ShareRecordsProps {
  /** Who would see them. */
  to: { name: string; detail?: HealthText; /** Checked against an official register. */ verified?: boolean };
  /** Their reason. */
  purpose: HealthText;
  kinds: ShareKind[];
  /** What they asked for. Marked in the list, but not ticked. */
  asked?: string[];
  /** Lengths to offer. The shortest is chosen first. Default 24 hours, 1 week, 1 month. */
  lengths?: ShareLength[];
  /** Shares them. Throw to say it didn't happen. */
  onShare: (choice: { kinds: string[]; until: number; includeNew: boolean }) => void | Promise<void>;
  onRefuse: () => void | Promise<void>;
  /** Current time in ms, for tests and previews. */
  now?: number;
  className?: string;
}
/** Consent for one person, one purpose and a set time. Nothing is ticked beforehand, and saying no is as easy as saying yes. */
export function ShareRecords({ to, purpose, kinds, asked = [], lengths = ["oneDay", "oneWeek", "oneMonth"], onShare, onRefuse, now, className }: ShareRecordsProps) {
  const { s, t, date, num } = useHealth(), id = useId(), tick = useNow(6e4, now === undefined), at = now ?? tick;
  const sorted = [...lengths].sort((a, b) => HOURS[a] - HOURS[b]);
  const [pick, setPick] = useState<string[]>([]), [len, setLen] = useState<ShareLength>(sorted[0] ?? "oneDay"), [fresh, setFresh] = useState(false), [state, setState] = useState<"idle" | "busy" | "none" | "fail" | "shared" | "refused">("idle"), [end, setEnd] = useState(0);
  const lock = useRef(false), out = useRef<HTMLParagraphElement>(null);
  const until = (at ?? 0) + HOURS[len] * 36e5, when = at === null ? "" : date(until, len === "oneDay" ? "both" : "medium");
  useEffect(() => { if (state === "shared" || state === "refused") out.current?.focus(); }, [state]);
  const run = async (yes: boolean) => {
    if (lock.current) return;
    if (yes && !pick.length) { setState("none"); document.getElementById(`${id}-0`)?.focus(); return; }
    lock.current = true; setState("busy");
    const stop = (now ?? Date.now()) + HOURS[len] * 36e5;
    try { await (yes ? onShare({ kinds: pick, until: stop, includeNew: fresh }) : onRefuse()); setEnd(stop); setState(yes ? "shared" : "refused"); } catch { setState("fail"); }
    lock.current = false;
  };
  if (state === "shared" || state === "refused") return <section className={cx("lkh-card lkh-share", className)}><p ref={out} tabIndex={-1} role="status" className="lkh-saved"><CheckIcon size={18} weight="bold" />{state === "shared" ? s("sharedOk", { date: date(end, len === "oneDay" ? "both" : "medium") }) : s("refused")}</p>{state === "shared" && <p className="lkh-small">{s("stopAny")}</p>}</section>;
  const row = (k: ShareKind, i: number) => <label key={k.id}><input id={`${id}-${i}`} type="checkbox" checked={pick.includes(k.id)} onChange={(e) => { setPick(e.target.checked ? [...pick, k.id] : pick.filter((x) => x !== k.id)); setState("idle"); }} /><span>{t(k.name)}{k.count !== undefined && <small> ({num(k.count)})</small>}{asked.includes(k.id) && <em>{s("askedFor")}</em>}</span></label>;
  const plain = kinds.filter((k) => !k.sensitive), extra = kinds.filter((k) => k.sensitive), what = pick.length === 1 ? s("thing") : s("things", { n: num(pick.length) });
  return (
    <section className={cx("lkh-card lkh-share", className)} aria-labelledby={id}>
      <header><h2 id={id}>{s("asks", { name: to.name })}</h2>{to.detail && <p className="lkh-small">{t(to.detail)}</p>}</header>
      {!to.verified && <p className="lkh-note" data-tone="orange"><WarningIcon size={18} />{s("notVerified")}</p>}
      <p><b>{s("why")}:</b> {t(purpose)}</p>
      <fieldset aria-describedby={`${id}-e`}><legend>{s("choose")}</legend>{plain.map(row)}</fieldset>
      {extra.length > 0 && <fieldset className="lkh-share__extra"><legend><LockIcon size={16} />{s("sensitive")}</legend><p className="lkh-small">{s("sensitiveHelp")}</p>{extra.map((k, i) => row(k, plain.length + i))}</fieldset>}
      <fieldset><legend>{s("howLong")}</legend><div className="lkh-seg">{sorted.map((l) => <button key={l} type="button" aria-pressed={l === len} onClick={() => setLen(l)}>{s(l)}</button>)}</div></fieldset>
      <label className="lkh-share__new"><input type="checkbox" checked={fresh} onChange={(e) => setFresh(e.target.checked)} /><span>{s("newOnes")}</span></label>
      <p role="alert" id={`${id}-e`} className="lkh-error">{state === "none" ? s("pickOne") : state === "fail" ? s("tryAgain") : ""}</p>
      <div className="lkh-share__do"><button type="button" className="lkh-btn" data-look="filled" aria-disabled={state === "busy" || undefined} onClick={() => run(true)}>{state === "busy" ? s("sharing") : pick.length && when ? s("shareN", { n: what, date: when }) : s("choose")}</button><button type="button" className="lkh-btn" onClick={() => run(false)}>{s("refuse")}</button></div>
      <p className="lkh-small">{s("stopAny")}</p>
    </section>
  );
}

export interface AccessGrant {
  id: string;
  name: string;
  detail?: HealthText;
  /** What they can see ("Test reports, prescriptions"). */
  what: HealthText;
  until: HealthDate;
  /** Stopped by the person before its time. */
  stoppedAt?: HealthDate;
  /** Last time they opened anything. */
  lastOpened?: HealthDate;
}
export interface AccessListProps {
  grants: AccessGrant[];
  /** Ends access at once. Throw to say it didn't happen. */
  onStop: (id: string) => void | Promise<void>;
  /** Current time in ms, for tests and previews. */
  now?: number;
  className?: string;
}
/** Everyone who can see the records now, when it ends, and one button to stop it. */
export function AccessList({ grants, onStop, now, className }: AccessListProps) {
  const { s, t, date, near } = useHealth(), id = useId(), tick = useNow(6e4, now === undefined), at = now ?? tick;
  const [stopped, setStopped] = useState<Record<string, number>>({}), [bad, setBad] = useState<string | null>(null), [busy, setBusy] = useState<string | null>(null);
  const over = (g: AccessGrant) => !!g.stoppedAt || g.id in stopped || (at !== null && (toMs(g.until) ?? 0) <= at), live = grants.filter((g) => !over(g) || g.id in stopped), past = grants.filter((g) => over(g) && !(g.id in stopped));
  const stop = async (g: AccessGrant) => { if (busy) return; setBusy(g.id); setBad(null); try { await onStop(g.id); setStopped((x) => ({ ...x, [g.id]: now ?? Date.now() })); } catch { setBad(g.id); } setBusy(null); };
  const row = (g: AccessGrant) => { const off = g.id in stopped; return (
    <li key={g.id} data-off={over(g) || undefined}><div><h3>{g.name}</h3>{g.detail && <p className="lkh-small">{t(g.detail)}</p>}<p>{s("canSee", { what: t(g.what) })}</p><p className="lkh-small">{[off ? s("stoppedNow") : g.stoppedAt ? s("stoppedOn", { date: date(g.stoppedAt) }) : over(g) ? s("ended", { date: date(g.until) }) : s("ends", { date: date(g.until, "both") }), g.lastOpened ? s("lastSeen", { when: near(g.lastOpened, at) }) : s("neverSeen")].join(" · ")}</p>
      <p role="status" className="lkh-small">{off && g.lastOpened ? s("keepCopy") : ""}</p><p role="alert" className="lkh-error">{bad === g.id ? s("tryAgain") : ""}</p></div>
      {!over(g) && <button type="button" className="lkh-btn" data-tone="red" aria-label={`${s("stop")}: ${g.name}`} disabled={busy === g.id} onClick={() => stop(g)}>{s("stop")}</button>}</li>); };
  return <section className={cx("lkh-card lkh-access", className)} aria-labelledby={id}><h2 id={id}>{s("access")}</h2>{live.length ? <ul>{live.map(row)}</ul> : <p className="lkh-quiet">{s("noAccess")}</p>}{past.length > 0 && <details><summary>{s("past")} ({past.length})</summary><ul>{past.map(row)}</ul></details>}</section>;
}

export interface AbhaFieldProps {
  /** Digits only (controlled). */
  value?: string;
  defaultValue?: string;
  /** Called with the digits typed so far, and whether there are 14. */
  onValueChange?: (digits: string, complete: boolean) => void;
  /** Error from your server ("This number isn't registered"). */
  error?: string;
  className?: string;
}
/** A 14-digit ABHA number, grouped as it's printed. Notices when someone types an Aadhaar number instead, and hides the number once it's complete. */
export function AbhaField({ value, defaultValue = "", onValueChange, error, className }: AbhaFieldProps) {
  const { s, num } = useHealth(), id = useId();
  const [v, setV] = useControllableState(value, defaultValue, (d: string) => onValueChange?.(d, readAbha(d).state === "ok"), "AbhaField"), [left, setLeft] = useState(false), [show, setShow] = useState(true);
  // Adding the dashes would throw the cursor to the end, so a fix in the middle would put digits in the wrong place.
  const input = useRef<HTMLInputElement>(null), caret = useRef<number | null>(null);
  useIsoLayoutEffect(() => { const el = input.current, n = caret.current; caret.current = null; if (!el || n === null || document.activeElement !== el) return; let p = 0; for (let k = 0; p < el.value.length && k < n; p++) if (/\d/.test(el.value[p]!)) k++; if (el.value[p] === "-" && p < el.value.length) p++; el.setSelectionRange(p, p); });
  const r = readAbha(v), hide = r.state === "ok" && !show, err = error ?? (left && r.state === "aadhaar" ? s("abhaAadhaar") : left && r.state === "short" ? s("abhaShort", { n: num(14 - r.digits.length) }) : r.state === "long" ? s("abhaLong") : "");
  return (
    <div className={cx("lkh-abha", className)}>
      <label htmlFor={id}>{s("abha")}</label>
      <div><input ref={input} id={id} inputMode="numeric" autoComplete="off" value={hide ? `••-••••-••••-${r.digits.slice(-4)}` : r.digits.length > 14 ? r.digits : abhaText(r.digits)} readOnly={hide} aria-invalid={!!err || undefined} aria-describedby={`${id}-h ${id}-e`} placeholder="00-0000-0000-0000"
        onChange={(e) => { caret.current = readAbha(e.target.value.slice(0, e.target.selectionStart ?? undefined)).digits.length; setV(readAbha(e.target.value).digits.slice(0, 16)); setLeft(false); }} onBlur={(e) => { setLeft(true); if (!e.currentTarget.parentElement?.contains(e.relatedTarget as Node)) setShow(false); }} onFocus={() => r.state !== "ok" && setShow(true)} />
        {r.state === "ok" && <button type="button" aria-label={s(show ? "hide" : "show")} onClick={() => setShow(!show)}>{show ? <EyeOffIcon size={20} /> : <EyeIcon size={20} />}</button>}</div>
      <p id={`${id}-h`} className="lkh-small">{s("abhaHint")}</p>
      <p id={`${id}-e`} role="alert" className="lkh-error">{err}</p>
    </div>
  );
}
