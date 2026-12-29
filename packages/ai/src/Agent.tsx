import { Fragment, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { cx, useIsoLayoutEffect, useNow } from "@aadi-ui/react";
import { CheckIcon, ChevronDownIcon, CloseIcon, DocIcon, LightbulbIcon, MinusIcon, SettingsIcon, ShieldIcon, WarningIcon } from "@aadi-ui/icons";
import { useAi, type AiLabels } from "./labels";
import { hostOf, isSecret, lineDiff, revealHidden, safeHref, showValue, tookText, type DiffLine } from "./safety";
import { AiText, type AiSource } from "./Text";
import "./ai.css";

/** Text with anything invisible marked. */
function Plain({ text }: { text: string }) { return <>{revealHidden(text).map((x, i) => (x.hidden ? <mark key={i} className="lkai-hid">{x.text}</mark> : <Fragment key={i}>{x.text}</Fragment>))}</>; }
function Long({ text, max = 1200 }: { text: string; max?: number }) { const { s } = useAi(), [all, setAll] = useState(false), cut = text.length > max; return <><pre className="lkai-pre" tabIndex={0}><Plain text={all || !cut ? text : `${text.slice(0, max)}…`} /></pre>{cut && <button type="button" className="lkai-link" onClick={() => setAll(!all)}>{s(all ? "showLess" : "showAll")}</button>}</>; }
function Spin() { return <i className="lkai-spin" aria-hidden="true" />; }

export interface AiThinkingProps {
  /** The AI's notes, if you show them. Without it there's nothing to open. */
  text?: string;
  /** Still thinking. */
  active?: boolean;
  /** How long it took, in ms. */
  took?: number;
  defaultOpen?: boolean;
  className?: string;
}
/** Thinking, folded away. Opens only when asked, and says it's the AI's own summary. */
export function AiThinking({ text, active, took, defaultOpen = false, className }: AiThinkingProps) {
  const { s } = useAi(), [open, setOpen] = useState(defaultOpen), id = useId(), t = took !== undefined ? tookText(took) : "";
  const head = <><LightbulbIcon size={18} /><span data-shine={active || undefined}>{active ? s("thinking") : t ? s("thought", { time: t }) : s("thoughtSome")}</span></>;
  if (!text) return <p className={cx("lkai-think", className)}><span className="lkai-think__head">{head}</span></p>;
  return <div className={cx("lkai-think", className)}><button type="button" className="lkai-think__head" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>{head}<ChevronDownIcon size={16} /></button><div id={id} hidden={!open} className="lkai-think__in"><AiText text={text} streaming={active} /><small>{s("thoughtNote")}</small></div></div>;
}

export type AiToolStatus = "writing" | "waiting" | "running" | "done" | "failed" | "denied" | "stopped";
const TOOL: Record<AiToolStatus, keyof AiLabels> = { writing: "toolWriting", waiting: "toolWaiting", running: "toolRunning", done: "toolDone", failed: "toolFailed", denied: "toolDenied", stopped: "toolStopped" };
export interface AiToolCallProps {
  /** What it's doing, in plain words ("Searching homestays"). Not the function's name. */
  title: string;
  status: AiToolStatus;
  icon?: ReactNode;
  /** One line on the result ("12 found"). */
  summary?: string;
  /** What was sent. Values under names like password or token are masked. */
  input?: unknown;
  /** What came back. Shown as plain text, never as formatting. */
  output?: unknown;
  /** What went wrong, in plain words. */
  error?: string;
  /** How long it took, in ms. */
  took?: number;
  /** Your own view of the result, always visible. */
  children?: ReactNode;
  defaultOpen?: boolean;
  className?: string;
}
/** Something the AI did or is doing, with exactly what it sent and what came back. */
export function AiToolCall({ title, status, icon, summary, input, output, error, took, children, defaultOpen = false, className }: AiToolCallProps) {
  const { s } = useAi(), [open, setOpen] = useState(defaultOpen), id = useId(), a = input === undefined ? "" : showValue(input), done = status === "done" || status === "failed", b = output === undefined ? "" : showValue(output), more = !!a || !!b || done;
  const mark = status === "running" || status === "writing" ? <Spin /> : status === "done" ? <CheckIcon size={14} weight="bold" /> : status === "failed" || status === "denied" ? <CloseIcon size={14} weight="bold" /> : status === "waiting" ? <ShieldIcon size={15} /> : <MinusIcon size={14} />;
  const head = <><span className="lkai-tool__icon" aria-hidden="true">{icon ?? <SettingsIcon size={18} />}</span><span className="lkai-tool__name"><b>{title}</b>{summary && <small>{summary}</small>}</span><span className="lkai-tool__state">{mark}<span>{s(TOOL[status])}{done && took !== undefined && tookText(took) ? `, ${tookText(took)}` : ""}</span></span></>;
  return (
    <section className={cx("lkai-tool", className)} data-status={status} aria-label={title}>
      {more ? <button type="button" className="lkai-tool__head" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>{head}<ChevronDownIcon size={16} /></button> : <div className="lkai-tool__head">{head}</div>}
      {error && <p className="lkai-tool__err"><WarningIcon size={16} />{error}</p>}
      {children && <div className="lkai-tool__view">{children}</div>}
      {more && <div id={id} hidden={!open} className="lkai-tool__in">{a && <><h4>{s("sent")}</h4><Long text={a} /></>}{(b || done) && <><h4>{s("got")}</h4>{b ? <Long text={b} /> : <p className="lkai-quiet">{s("nothingBack")}</p>}</>}</div>}
    </section>
  );
}

export interface AiApprovalProps {
  /** What it wants to do, as a question ("Send this message to Meera?"). */
  title: string;
  /** Exactly what will happen, one line each. Shown in full, with hidden characters marked and secrets masked. */
  details?: { label: string; value: string }[];
  /** "high" for things that cost money, reach other people or can't be undone. Hides "Always allow". */
  risk?: "normal" | "high";
  /** Say when it can't be undone. */
  permanent?: boolean;
  /** Where the idea came from, if it wasn't the person ("a web page it read"). Leave out when the person asked for it. */
  suggestedBy?: string;
  /** Names exactly what "always" covers ("Always allow reading this folder"). Leave out to offer only once. */
  alwaysLabel?: string;
  /** The yes button. Default "Allow once"; better to name the act ("Send message"). */
  allowLabel?: string;
  /** Called with the details that were on screen, so you can check that they're what runs. Throw if it didn't go through. */
  onDecide: (answer: "once" | "always" | "deny", details: { label: string; value: string }[]) => void | Promise<void>;
  /** ms after which it no longer counts. */
  expiresAt?: number;
  /** A decision already made. */
  decided?: "once" | "always" | "deny" | null;
  /** ms for which presses are ignored after it appears or changes. Default 700. */
  settle?: number;
  /** Current time in ms, for tests and previews. */
  now?: number;
  className?: string;
}
/**
 * Asks before the AI does something. It never takes focus, ignores presses in the
 * first moment, and stops to say so if the details change underneath you. Your
 * server must still check the answer: a button can't protect anything by itself.
 */
export function AiApproval({ title, details = [], risk = "normal", permanent, suggestedBy, alwaysLabel, allowLabel, onDecide, expiresAt, decided, settle = 700, now, className }: AiApprovalProps) {
  const { s } = useAi(), id = useId(), [mine, setMine] = useState<"once" | "always" | "deny" | null>(null), [busy, setBusy] = useState(false), [bad, setBad] = useState(false), [changed, setChanged] = useState(false), ready = useRef(0), lock = useRef(false), end = useRef<HTMLParagraphElement>(null);
  const [armed, setArmed] = useState(false), tick = useNow(1000, now === undefined && expiresAt !== undefined), at = now ?? tick, sig = JSON.stringify([title, details]), seen = useRef(sig);
  const answer = decided ?? mine, left = expiresAt !== undefined && at !== null ? Math.ceil((expiresAt - at) / 1000) : null, late = !answer && left !== null && left <= 0;
  useIsoLayoutEffect(() => { if (seen.current !== sig) { seen.current = sig; setChanged(true); } ready.current = performance.now() + settle; setArmed(false); const t = setTimeout(() => setArmed(true), settle); return () => clearTimeout(t); }, [sig, settle]);
  useEffect(() => { if (mine) end.current?.focus({ preventScroll: true }); }, [mine]);
  const go = async (a: "once" | "always" | "deny") => {
    if (lock.current || answer || late || (a !== "deny" && performance.now() < ready.current)) return;
    lock.current = true; setBusy(true); setBad(false);
    try { await onDecide(a, details); setMine(a); } catch { setBad(true); }
    lock.current = false; setBusy(false);
  };
  const odd = [title, ...details.flatMap((d) => [d.label, d.value])].some((x) => revealHidden(x).some((y) => y.hidden));
  if (answer || late) return <section className={cx("lkai-ask", className)} data-answer={late ? "late" : answer} aria-labelledby={id}><h3 id={id}><Plain text={title} /></h3><p ref={end} tabIndex={-1} className="lkai-ask__end">{late ? <MinusIcon size={16} /> : answer === "deny" ? <CloseIcon size={16} weight="bold" /> : <CheckIcon size={16} weight="bold" />}{late ? s("expired") : answer === "deny" ? s("denied") : answer === "always" ? alwaysLabel ?? s("always") : s("allowed")}</p></section>;
  return (
    <section className={cx("lkai-ask", className)} data-risk={risk} aria-labelledby={id}>
      <p className="lk-sr-only" role="status">{s("toolWaiting")}: {title}</p>
      <h3 id={id}><Plain text={title} /></h3>
      {suggestedBy && <p className="lkai-ask__warn"><WarningIcon size={17} />{s("from", { name: suggestedBy })}</p>}
      {odd && <p className="lkai-ask__warn"><WarningIcon size={17} />{s("hiddenFound")}</p>}
      {details.length > 0 && <dl>{details.map((d, i) => <div key={i}><dt><Plain text={d.label} /></dt><dd dir="auto">{isSecret(d.label) ? "••••••" : <Plain text={d.value} />}</dd></div>)}</dl>}
      {permanent && <p className="lkai-ask__perm">{s("cantUndo")}</p>}
      <p role="alert" className="lkai-error">{bad ? s("decideFailed") : changed ? s("changed") : ""}</p>
      <div className="lkai-ask__do"><button type="button" className="lkai-btn" data-look="filled" data-danger={risk === "high" && permanent ? "" : undefined} aria-disabled={!armed || busy || undefined} onClick={() => go("once")}>{busy ? s("working") : allowLabel ?? s("allow")}</button>{alwaysLabel && risk !== "high" && <button type="button" className="lkai-btn" aria-disabled={!armed || busy || undefined} onClick={() => go("always")}>{alwaysLabel}</button>}<button type="button" className="lkai-btn" onClick={() => go("deny")}>{s("deny")}</button>{left !== null && <small aria-hidden="true">{s("timeLeft", { n: left })}</small>}</div>
    </section>
  );
}

export interface AiQuestionProps {
  question: string;
  options: { value: string; label: string; note?: string }[];
  /** Pick more than one. */
  multiple?: boolean;
  /** Offer a box for another answer. Default true. */
  other?: boolean;
  /** Called with the chosen values, and any typed answer. */
  onAnswer: (values: string[], other: string) => void;
  /** Shows a Skip button. */
  onSkip?: () => void;
  className?: string;
}
/** The AI asks and you choose. One press answers when there's a single choice. */
export function AiQuestion({ question, options, multiple, other = true, onAnswer, onSkip, className }: AiQuestionProps) {
  const { s } = useAi(), id = useId(), [pick, setPick] = useState<string[]>([]), [text, setText] = useState(""), [done, setDone] = useState<string | null>(null), end = useRef<HTMLParagraphElement>(null);
  useEffect(() => { if (done !== null) end.current?.focus({ preventScroll: true }); }, [done]);
  const send = (v: string[], o: string) => { if (done !== null || (!v.length && !o.trim())) return; setDone(s("answered", { text: [...v.map((x) => options.find((y) => y.value === x)?.label ?? x), o.trim()].filter(Boolean).join(", ") })); onAnswer(v, o.trim()); };
  return (
    <section className={cx("lkai-q", className)} aria-labelledby={id}>
      <h3 id={id}>{question}</h3>
      {done !== null ? <p ref={end} tabIndex={-1} className="lkai-ask__end"><CheckIcon size={16} weight="bold" />{done}</p> : <>
        <ul>{options.map((o) => <li key={o.value}><button type="button" aria-pressed={multiple ? pick.includes(o.value) : undefined} onClick={() => (multiple ? setPick(pick.includes(o.value) ? pick.filter((x) => x !== o.value) : [...pick, o.value]) : send([o.value], ""))}>{multiple && <span className="lkai-task" aria-hidden="true">{pick.includes(o.value) && <CheckIcon size={12} weight="bold" />}</span>}<span><b>{o.label}</b>{o.note && <small>{o.note}</small>}</span></button></li>)}</ul>
        <form onSubmit={(e) => { e.preventDefault(); send(pick, text); }}>{other && <input aria-label={s("yourAnswer")} placeholder={s("other")} value={text} onChange={(e) => setText(e.target.value)} />}{(other || multiple) && <button type="submit" className="lkai-btn" data-look="filled" disabled={!text.trim() && !pick.length}>{s("answer")}</button>}{onSkip && <button type="button" className="lkai-btn" onClick={() => { setDone(s("skipped")); onSkip(); }}>{s("skip")}</button>}</form>
      </>}
    </section>
  );
}

export interface AiPlanStep { id: string; title: string; status: "todo" | "doing" | "done" | "failed" | "skipped"; note?: string }
const STEP: Record<AiPlanStep["status"], keyof AiLabels> = { todo: "stepTodo", doing: "stepDoing", done: "stepDone", failed: "stepFailed", skipped: "stepSkipped" };
export interface AiPlanProps {
  steps: AiPlanStep[];
  title?: string;
  className?: string;
}
/** What the AI means to do, ticked off as it goes. */
export function AiPlan({ steps, title, className }: AiPlanProps) {
  const { s } = useAi(), id = useId(), n = steps.filter((x) => x.status === "done").length;
  return <section className={cx("lkai-plan", className)} aria-labelledby={id}><header><h3 id={id}>{title ?? s("plan")}</h3><p role="status">{s("progress", { n, total: steps.length })}</p></header><ol>{steps.map((x) => <li key={x.id} data-status={x.status} aria-current={x.status === "doing" ? "step" : undefined}><span className="lkai-plan__mark" aria-hidden="true">{x.status === "done" ? <CheckIcon size={13} weight="bold" /> : x.status === "failed" ? <CloseIcon size={13} weight="bold" /> : x.status === "skipped" ? <MinusIcon size={13} /> : x.status === "doing" ? <Spin /> : null}</span><span><b>{x.title}</b><span className="lk-sr-only">, {s(STEP[x.status])}</span>{(x.note || x.status === "failed" || x.status === "skipped") && <small>{x.note ?? s(STEP[x.status])}</small>}</span></li>)}</ol></section>;
}

export interface AiSourcesProps {
  sources: AiSource[];
  defaultOpen?: boolean;
  className?: string;
}
/** The pages a reply used. Shows each real site, and loads nothing from them. */
export function AiSources({ sources, defaultOpen = false, className }: AiSourcesProps) {
  const { s } = useAi(), [open, setOpen] = useState(defaultOpen), id = useId();
  if (!sources.length) return null;
  return <div className={cx("lkai-sources", className)}><button type="button" className="lkai-think__head" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}><DocIcon size={18} /><span>{sources.length === 1 ? s("source") : s("sources", { n: sources.length })}</span><ChevronDownIcon size={16} /></button><ol id={id} hidden={!open}>{sources.map((x) => { const h = x.url ? safeHref(x.url) : null, body = <><span className="lkai-cite" aria-hidden="true">{x.n}</span><span><b>{x.title}</b>{h && <small>{hostOf(h)}</small>}{x.quote && <small>“{x.quote}”</small>}</span></>; return <li key={x.n}>{h ? <a href={h} target="_blank" rel="noopener noreferrer nofollow">{body}</a> : <div>{body}</div>}</li>; })}</ol></div>;
}

export interface AiChangesProps {
  /** File name. */
  file: string;
  /** Text before. null for a new file. */
  before: string | null;
  /** Text after. null for a deleted file. */
  after: string | null;
  onKeep?: () => void | Promise<void>;
  onUndo?: () => void | Promise<void>;
  /** Unchanged lines kept around each change. Default 3. */
  around?: number;
  className?: string;
}
/** What the AI changed in a file, line by line, to keep or undo. */
export function AiChanges({ file, before, after, onKeep, onUndo, around = 3, className }: AiChangesProps) {
  const { s } = useAi(), id = useId(), [open, setOpen] = useState<number[]>([]), [state, setState] = useState<"" | "busy" | "kept" | "undone" | "bad">("");
  const nul = (before ?? "").includes("\0") || (after ?? "").includes("\0");
  const lines = useMemo(() => (nul ? [] : lineDiff(before ?? "", after ?? "")), [before, after, nul]);
  const add = lines.filter((x) => x.kind === "add").length, del = lines.filter((x) => x.kind === "del").length;
  const parts = useMemo(() => { const near = new Uint8Array(lines.length); lines.forEach((x, i) => { if (x.kind !== "same") for (let k = Math.max(0, i - around); k <= Math.min(lines.length - 1, i + around); k++) near[k] = 1; }); const out: { hide: boolean; list: DiffLine[]; at: number }[] = []; lines.forEach((x, i) => { const hide = !near[i], l = out[out.length - 1]; if (l && l.hide === hide) l.list.push(x); else out.push({ hide, list: [x], at: i }); }); return out.map((p) => (p.hide && p.list.length < 3 ? { ...p, hide: false } : p)); }, [lines, around]);
  const act = async (fn: (() => void | Promise<void>) | undefined, to: "kept" | "undone") => { if (state === "busy") return; setState("busy"); try { await fn?.(); setState(to); } catch { setState("bad"); } };
  return (
    <section className={cx("lkai-diff", className)} aria-labelledby={id}>
      <header><h3 id={id}><bdi>{file}</bdi></h3><p>{before === null ? <span>{s("newFile")}</span> : after === null ? <span>{s("deletedFile")}</span> : null}{add > 0 && <span data-kind="add">+{add}<span className="lk-sr-only"> {s("added", { n: add })}</span></span>}{del > 0 && <span data-kind="del">−{del}<span className="lk-sr-only"> {s("removed", { n: del })}</span></span>}</p></header>
      {nul ? <p className="lkai-quiet">{s("binary")}</p> : !add && !del ? <p className="lkai-quiet">{s(before !== after && before !== null && after !== null ? "endings" : "noChange")}</p>
        : <div className="lkai-diff__scroll" tabIndex={0} role="group" aria-label={file}><table><tbody>{parts.map((p) => (p.hide && !open.includes(p.at) ? <tr key={p.at} className="lkai-diff__more"><td colSpan={4}><button type="button" onClick={() => setOpen([...open, p.at])}>{s("hiddenLines", { n: p.list.length })}</button></td></tr> : p.list.map((x, i) => <tr key={`${p.at}-${i}`} data-kind={x.kind}><td>{x.a}</td><td>{x.b}</td><td>{x.kind === "add" ? "+" : x.kind === "del" ? "−" : ""}</td><td><Plain text={x.text} /></td></tr>)))}</tbody></table></div>}
      {(onKeep || onUndo) && <footer><p role="status">{state === "kept" ? s("kept") : state === "undone" ? s("undone") : ""}</p>{state === "bad" && <p role="alert" className="lkai-error">{s("decideFailed")}</p>}{state !== "kept" && state !== "undone" && <>{onUndo && <button type="button" className="lkai-btn" onClick={() => act(onUndo, "undone")}>{s("undo")}</button>}{onKeep && <button type="button" className="lkai-btn" data-look="filled" onClick={() => act(onKeep, "kept")}>{s("keep")}</button>}</>}</footer>}
    </section>
  );
}

export interface AiUsageProps {
  /** Tokens used. */
  used: number;
  /** Most it can hold. Leave out if you don't know. */
  max?: number;
  /** What's using it. */
  parts?: { label: string; value: number }[];
  /** Cost so far, already written ("₹4.20"). */
  cost?: string;
  className?: string;
}
/** How full the conversation is. Speaks up at 80% and when it's full. */
export function AiUsage({ used, max, parts, cost, className }: AiUsageProps) {
  const { s } = useAi(), u = Math.max(0, Number.isFinite(used) ? used : 0), ok = max !== undefined && max > 0, f = ok ? Math.min(1, u / max) : 0, short = (n: number) => new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n), sum = parts?.reduce((a, p) => a + Math.max(0, p.value), 0) ?? 0;
  return <section className={cx("lkai-usage", className)} data-level={f >= 1 ? "full" : f >= 0.8 ? "high" : undefined}><header><b>{s("context")}</b><span>{ok ? s("used", { n: short(u), max: short(max) }) : s("usedOnly", { n: short(u) })}</span></header>{ok && <div className="lkai-usage__bar" role="meter" aria-label={s("context")} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(f * 100)}><i style={{ width: `${f * 100}%` }} /></div>}{ok && f >= 0.8 && <p>{s(f >= 1 ? "full" : "nearFull")}</p>}{parts && parts.length > 0 && <ul>{parts.map((p, i) => <li key={i}><span>{p.label}</span><span>{short(Math.max(0, p.value))}{sum > 0 && <small> {Math.round((Math.max(0, p.value) / sum) * 100)}%</small>}</span></li>)}</ul>}{cost && <p>{s("cost", { cost })}</p>}</section>;
}

export interface AiOrbProps {
  state: "idle" | "listening" | "thinking" | "speaking" | "off";
  /** Loudness from 0 to 1, for listening and speaking. */
  level?: number;
  /** Size in px. Default 120. */
  size?: number;
  /** Show the state in words underneath. Default true. */
  showLabel?: boolean;
  className?: string;
}
/** A soft light for voice: breathes when ready, follows the voice, turns while thinking. */
export function AiOrb({ state, level = 0, size = 120, showLabel = true, className }: AiOrbProps) {
  const { s } = useAi(), l = Math.max(0, Math.min(1, Number.isFinite(level) ? level : 0)), word = s(({ idle: "orbIdle", listening: "orbListening", thinking: "orbThinking", speaking: "orbSpeaking", off: "orbOff" } as const)[state]);
  return <div className={cx("lkai-orb", className)} data-state={state} style={{ "--s": `${size}px`, "--l": l.toFixed(3) } as React.CSSProperties}><div aria-hidden="true"><i /><i /><i /></div><p role="status" className={showLabel ? undefined : "lk-sr-only"}>{word}</p></div>;
}
