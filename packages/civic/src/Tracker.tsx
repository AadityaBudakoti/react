import { useId, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Button, cx, useNow, useReducedMotion } from "@aadi-ui/react";
import { AlertIcon, CheckIcon, LinkIcon, ReplyIcon } from "@aadi-ui/icons";
import { toMs, useCivic, type CivicDate } from "./lang";
import type { CivicKey } from "./strings";
import { ComplaintStatusBadge, CopyButton, Deadline, isOpen } from "./Status";
import type { CivicPhoto, Complaint, ComplaintEvent, ComplaintEventKind } from "./types";
import "./civic.css";

const KIND: Record<ComplaintEventKind, [CivicKey, string]> = {
  submitted: ["eSubmitted", "gray"], assigned: ["eAssigned", "blue"], reassigned: ["eReassigned", "blue"], started: ["eStarted", "blue"], "info-asked": ["eInfoAsked", "orange"], "info-given": ["eInfoGiven", "gray"], interim: ["eInterim", "orange"], resolved: ["eResolved", "green"], rejected: ["eRejected", "red"], reopened: ["eReopened", "orange"], appealed: ["eAppealed", "orange"], escalated: ["eEscalated", "orange"], merged: ["eMerged", "gray"], withdrawn: ["eWithdrawn", "gray"], closed: ["eClosed", "gray"], note: ["eNote", "gray"],
};

/** Newest first. Events without a usable date stay next to the one they arrived after. */
export function sortEvents(events: ComplaintEvent[]): ComplaintEvent[] {
  let last = -Infinity;
  return events.map((e, i) => { const m = toMs(e.at); if (m !== null) last = m; return { e, i, m: m ?? last }; }).sort((a, b) => b.m - a.m || b.i - a.i).map((x) => x.e);
}

export interface ComplaintTrackerProps {
  complaint: Complaint;
  /** Called when the office asked for something and the citizen wants to answer. */
  onReply?: () => void;
  /** Opens the complaint this one was joined with. */
  onOpenMerged?: (id: string) => void;
  /** Extra content under the header, such as `ResolutionReview`. */
  children?: ReactNode;
  /** Updates shown before "Show all". Default 5. */
  limit?: number;
  /** Current time in ms, for tests and previews. */
  now?: number;
  className?: string;
}
/**
 * A complaint from start to finish: where it stands, how long is left, and every
 * step with its reason, including the awkward ones (sent elsewhere, delayed,
 * turned down, opened again).
 */
export function ComplaintTracker({ complaint: c, onReply, onOpenMerged, children, limit = 5, now, className }: ComplaintTrackerProps) {
  const { s, t, tLang, num, date } = useCivic(), id = useId();
  const [all, setAll] = useState(false);
  const events = sortEvents(c.events ?? []), shown = all || events.length <= limit + 1 ? events : events.slice(0, limit);
  const ask = c.status === "need-info" ? events.find((e) => e.kind === "info-asked") : undefined;
  return (
    <article className={cx("lkv-track", className)} aria-labelledby={`${id}-t`}>
      <header>
        <div className="lkv-track__top"><ComplaintStatusBadge status={c.status} /><Deadline dueBy={c.dueBy} status={c.status} now={now} /></div>
        <h2 id={`${id}-t`} lang={tLang(c.title)}>{t(c.title)}</h2>
        <p className="lkv-meta">{[c.place && t(c.place), c.office && t(c.office)].filter(Boolean).join(" · ")}</p>
        <div className="lkv-track__id"><span><small>{s("complaintNo")}</small><b translate="no">{c.id}</b></span><CopyButton text={c.id} label={s("complaintNo")} /></div>
      </header>
      {c.status === "need-info" && <div className="lkv-note lkv-ask" data-tone="orange"><AlertIcon size={20} /><div><b>{s("needYou")}</b>{ask?.note && <p lang={tLang(ask.note)}>{t(ask.note)}</p>}{onReply && <Button size="sm" tone="orange" leadingIcon={<ReplyIcon size={15} />} onClick={onReply}>{s("reply")}</Button>}</div></div>}
      {c.status === "merged" && c.mergedInto && <div className="lkv-note" data-tone="blue"><LinkIcon size={18} />{onOpenMerged ? <button type="button" className="lkv-link" onClick={() => onOpenMerged(c.mergedInto!)}>{s("mergedInto", { id: c.mergedInto })}</button> : <p>{s("mergedInto", { id: c.mergedInto })}</p>}</div>}
      {children}
      {events.length > 0 && (
        <section aria-labelledby={`${id}-h`}>
          <h3 id={`${id}-h`}>{s("history")}<small>{s("newestFirst")}</small></h3>
          <ol className="lkv-steps">
            {shown.map((e, i) => {
              const [key, tone] = KIND[e.kind] ?? KIND.note, when = e.at ? date(e.at, typeof e.at === "string" && e.at.length === 10 ? "medium" : "datetime") : "";
              return (
                <li key={e.id} data-tone={tone} data-now={(i === 0 && isOpen(c.status)) || undefined}>
                  <span className="lkv-steps__dot" aria-hidden="true">{!(i === 0 && isOpen(c.status)) && <CheckIcon size={11} weight="bold" />}</span>
                  <div>
                    <b>{e.title ? t(e.title) : s(key)}</b>
                    <span className="lkv-meta">{[when || s("noDate"), e.by && t(e.by)].filter(Boolean).join(" · ")}</span>
                    {e.note ? <p lang={tLang(e.note)}>{t(e.note)}</p> : e.kind === "rejected" && <p>{s("noReason")}</p>}
                    {e.newDue && date(e.newDue) && <p><b>{s("newDate", { date: date(e.newDue) })}</b></p>}
                    {!!e.photos?.length && <span className="lkv-steps__pics">{e.photos.map((p) => <img key={p.src} src={p.src} alt={p.alt} loading="lazy" />)}</span>}
                  </div>
                </li>
              );
            })}
          </ol>
          {events.length > limit + 1 && <button type="button" className="lkv-link" aria-expanded={all} onClick={() => setAll(!all)}>{all ? s("showLess") : s("showAll", { n: num(events.length) })}</button>}
        </section>
      )}
    </article>
  );
}

export interface ResolutionReason { id: string; label: string }
export interface ResolutionReviewProps {
  before?: CivicPhoto;
  /** Photo of the finished work. When it's missing the card says so. */
  after?: CivicPhoto;
  /** Called with the answer. Return a promise; if it fails, everything typed stays. */
  onAnswer: (answer: { fixed: true } | { fixed: false; reason: string; comment: string }) => void | Promise<void>;
  /** Reasons to choose from. Default: nothing done, partly fixed, broke again, wrong place. */
  reasons?: ResolutionReason[];
  /** Last day to open it again. After it, only the appeal is offered. */
  reopenUntil?: CivicDate;
  /** Appeal to a senior officer. */
  onAppeal?: () => void;
  /** Already answered. */
  answered?: "fixed" | "reopened";
  /** Current time in ms, for tests and previews. */
  now?: number;
  className?: string;
}
/** Asks the citizen, not the office, whether the work is done. "No" is as easy to press as "yes". */
export function ResolutionReview({ before, after, onAnswer, reasons, reopenUntil, onAppeal, answered, now, className }: ResolutionReviewProps) {
  const { s, date, daysUntil } = useCivic(), id = useId(), reduced = useReducedMotion();
  const clock = useNow(60000, now === undefined), at = now ?? clock;
  const [open, setOpen] = useState(false), [reason, setReason] = useState(""), [comment, setComment] = useState("");
  const [state, setState] = useState<"idle" | "yes" | "no" | "fail" | "why">("idle"), [done, setDone] = useState(answered);
  const list = reasons ?? (["r1", "r2", "r3", "r4"] as const).map((k) => ({ id: k, label: s(k) }));
  const left = reopenUntil && at !== null ? daysUntil(reopenUntil, at) : null, over = left !== null && left < 0;
  const answer = async (fixed: boolean) => {
    if (state === "yes" || state === "no") return;
    if (!fixed && !reason) return setState("why");
    setState(fixed ? "yes" : "no");
    try { await onAnswer(fixed ? { fixed: true } : { fixed: false, reason, comment: comment.trim() }); setDone(fixed ? "fixed" : "reopened"); setState("idle"); } catch { setState("fail"); }
  };
  const pic = (p: CivicPhoto | undefined, label: string) => <figure>{p ? <img src={p.src} alt={p.alt} /> : <span className="lkv-review__none">{s("noPhotoAfter")}</span>}<figcaption>{label}</figcaption></figure>;
  return (
    <section className={cx("lkv-review", className)} aria-labelledby={`${id}-t`}>
      <h3 id={`${id}-t`}>{s("reviewTitle")}</h3>
      {(before || after) && <div className="lkv-review__pics">{before && pic(before, s("before"))}{pic(after, s("after"))}</div>}
      <div role="status">{done && <p className="lkv-note" data-tone={done === "fixed" ? "green" : "blue"}><CheckIcon size={18} />{s(done === "fixed" ? "thanksFixed" : "thanksReopen")}</p>}</div>
      {!done && (over ? <><p className="lkv-hint">{s("reopenOver", { date: date(reopenUntil!) })}</p>{onAppeal && <Button variant="tinted" block onClick={onAppeal}>{s("appeal")}</Button>}</> : <>
        <div className="lkv-review__ask">
          <Button variant="tinted" tone="green" loading={state === "yes"} disabled={state === "no"} onClick={() => answer(true)}>{s("yesFixed")}</Button>
          <Button variant="tinted" tone="red" aria-expanded={open} aria-controls={`${id}-w`} disabled={state === "yes"} onClick={() => setOpen(!open)}>{s("notFixed")}</Button>
        </div>
        <AnimatePresence initial={false}>
          {open && (
            <motion.div id={`${id}-w`} className="lkv-review__why" initial={reduced ? false : { height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={reduced ? undefined : { height: 0, opacity: 0 }} transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 40 }}>
              <fieldset aria-describedby={state === "why" ? `${id}-e` : undefined}><legend className="lkv-label">{s("whyNot")}</legend>{list.map((r) => <label key={r.id} className="lkv-radio"><input type="radio" name={`${id}-r`} checked={reason === r.id} onChange={() => { setReason(r.id); setState("idle"); }} />{r.label}</label>)}</fieldset>
              <p role="alert" id={`${id}-e`} className="lkv-error">{state === "why" ? s("needWhy") : ""}</p>
              <label className="lkv-label" htmlFor={`${id}-c`}>{s("whyMore")} <small>{s("optional")}</small></label>
              <textarea id={`${id}-c`} className="lkv-input" rows={2} value={comment} onChange={(e) => setComment(e.target.value)} />
              <Button block loading={state === "no"} onClick={() => answer(false)}>{s("reopen")}</Button>
            </motion.div>
          )}
        </AnimatePresence>
        <p role="alert" className="lkv-error">{state === "fail" ? s("rateFail") : ""}</p>
        {reopenUntil && date(reopenUntil) && <p className="lkv-hint">{s("reopenUntil", { date: date(reopenUntil) })}</p>}
      </>)}
    </section>
  );
}
