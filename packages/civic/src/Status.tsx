import { useState, type ReactNode } from "react";
import { cx, useNow } from "@aadi-ui/react";
import { BanIcon, CheckCircleIcon, ClockIcon, CopyIcon, InboxIcon, LinkIcon, LocationIcon, ReplyIcon, UndoIcon, UserCheckIcon, UsersIcon, WarningIcon } from "@aadi-ui/icons";
import { useCivic, type CivicDate } from "./lang";
import type { CivicKey } from "./strings";
import type { Complaint, ComplaintStatus } from "./types";
import { copyText } from "./utils";
import "./civic.css";

export const STATUS: Record<ComplaintStatus, { key: CivicKey; tone: string; icon: (p: { size: number }) => ReactNode }> = {
  submitted: { key: "sSubmitted", tone: "gray", icon: (p) => <InboxIcon {...p} /> },
  assigned: { key: "sAssigned", tone: "blue", icon: (p) => <UserCheckIcon {...p} /> },
  "in-progress": { key: "sProgress", tone: "blue", icon: (p) => <ClockIcon {...p} /> },
  "need-info": { key: "sNeedInfo", tone: "orange", icon: (p) => <ReplyIcon {...p} /> },
  resolved: { key: "sResolved", tone: "green", icon: (p) => <CheckCircleIcon {...p} /> },
  closed: { key: "sClosed", tone: "gray", icon: (p) => <CheckCircleIcon {...p} /> },
  rejected: { key: "sRejected", tone: "red", icon: (p) => <BanIcon {...p} /> },
  merged: { key: "sMerged", tone: "gray", icon: (p) => <LinkIcon {...p} /> },
  withdrawn: { key: "sWithdrawn", tone: "gray", icon: (p) => <UndoIcon {...p} /> },
};
/** Still being worked on, so a deadline means something. */
export const isOpen = (st: ComplaintStatus) => st === "submitted" || st === "assigned" || st === "in-progress" || st === "need-info";

export interface ComplaintStatusBadgeProps {
  status: ComplaintStatus;
  className?: string;
}
/** A complaint's status as an icon and a word, never colour alone. */
export function ComplaintStatusBadge({ status, className }: ComplaintStatusBadgeProps) {
  const { s } = useCivic(), m = STATUS[status] ?? STATUS.submitted;
  return <span className={cx("lkv-badge", className)} data-tone={m.tone}>{m.icon({ size: 14 })}{s(m.key)}</span>;
}

export interface DeadlineProps {
  /** Date it should be fixed by; null or left out reads "No date given yet". */
  dueBy?: CivicDate | null;
  /** Complaint status: nothing shows once it's finished, and it's paused while waiting for the citizen. */
  status?: ComplaintStatus;
  /** Current time in ms, for tests and previews. Default: the clock. */
  now?: number;
  className?: string;
}
/** "Due in 3 days", "Due today" or "2 days late", in whole calendar days in the pack's time zone. */
export function Deadline({ dueBy, status = "in-progress", now, className }: DeadlineProps) {
  const { s, num, date, daysUntil } = useCivic();
  const clock = useNow(60000, now === undefined), at = now ?? clock;
  if (!isOpen(status)) return null;
  const line = (text: string, tone?: string, icon?: ReactNode, by?: string) => <span className={cx("lkv-due", className)} data-tone={tone}>{icon}<b>{text}</b>{by && <span>{by}</span>}</span>;
  if (status === "need-info") return line(s("paused"));
  const by = dueBy ? date(dueBy) : "";
  if (!dueBy || !by) return line(s("noDue"));
  const byLine = s("by", { date: by });
  if (at === null) return line(byLine);
  const d = daysUntil(dueBy, at)!;
  if (d < 0) return line(d === -1 ? s("late1") : s("late", { n: num(-d) }), "red", <WarningIcon size={15} />, byLine);
  return line(d === 0 ? s("dueToday") : d === 1 ? s("dueTomorrow") : s("dueIn", { n: num(d) }), d <= 1 ? "orange" : undefined, <ClockIcon size={15} />, byLine);
}

export interface CopyButtonProps {
  /** Text to copy. */
  text: string;
  /** What it is, for the accessible name ("Complaint number"). */
  label: string;
}
/** Small copy button that says when it worked, and does nothing misleading when the browser refuses. */
export function CopyButton({ text, label }: CopyButtonProps) {
  const { s } = useCivic(), [ok, setOk] = useState(false);
  return <button type="button" className="lkv-copy" data-ok={ok || undefined} aria-label={`${s("copy")}: ${label}`} onClick={async () => { if (await copyText(text)) { setOk(true); setTimeout(() => setOk(false), 1800); } }}><CopyIcon size={15} /><span role="status">{ok ? s("copied") : s("copy")}</span></button>;
}

export const peopleText = (c: ReturnType<typeof useCivic>, n?: number) => (!n ? c.s("supportersNone") : n === 1 ? c.s("supporter") : c.s("supporters", { n: c.num(n) }));

export interface ComplaintCardProps {
  complaint: Complaint;
  /** Page it opens. */
  href?: string;
  /** Called when it's pressed (without `href` it becomes a button). */
  onSelect?: (id: string) => void;
  /** Current time in ms, for tests and previews. */
  now?: number;
  className?: string;
}
/** One complaint in a list: what, where, status and how long is left. */
export function ComplaintCard({ complaint: c, href, onSelect, now, className }: ComplaintCardProps) {
  const cv = useCivic(), { s, t, date } = cv;
  const inner = (
    <>
      {c.photo && <img src={c.photo.src} alt="" loading="lazy" />}
      <span className="lkv-card__body">
        <span className="lkv-card__top"><ComplaintStatusBadge status={c.status} />{!!c.supporters && c.supporters > 1 && <span className="lkv-meta"><UsersIcon size={14} />{peopleText(cv, c.supporters)}</span>}</span>
        <b lang={cv.tLang(c.title)}>{t(c.title)}</b>
        {c.place && <span className="lkv-meta"><LocationIcon size={14} />{t(c.place)}</span>}
        <span className="lkv-card__foot">{isOpen(c.status) ? <Deadline dueBy={c.dueBy} status={c.status} now={now} /> : c.status === "merged" && c.mergedInto ? <span className="lkv-meta">{s("mergedInto", { id: c.mergedInto })}</span> : c.filedAt && <span className="lkv-meta">{s("filed", { date: date(c.filedAt) })}</span>}<span className="lkv-id">{c.id}</span></span>
      </span>
    </>
  );
  const cls = cx("lkv-card", className);
  return href ? <a className={cls} href={href} onClick={() => onSelect?.(c.id)}>{inner}</a> : onSelect ? <button type="button" className={cls} onClick={() => onSelect(c.id)}>{inner}</button> : <div className={cls}>{inner}</div>;
}
