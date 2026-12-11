import { useId } from "react";
import { Button, DropdownMenu, Switch, Tooltip, cx } from "@aadi-ui/react";
import type { MenuEntry } from "@aadi-ui/react";
import { Avatar } from "../title-bar/TitleBar";
import type { Person } from "../title-bar/TitleBar";
import { fullTime, relativeTime } from "./time";
import "./review.css";

export type MarkupMode = "all" | "simple" | "none" | "original";

export interface TrackedChange {
  id: string;
  kind: "insert" | "delete" | "format" | "replace";
  author: Person;
  createdAt: number;
  /** The inserted/deleted text (for replace: the new text). */
  text?: string;
  /** For replace: the old text. */
  oldText?: string;
  /** For format: "Bold", "Font: Helvetica → Georgia". */
  detail?: string;
}

export interface ReviewBarProps {
  /** Whether Track Changes is on. */
  tracking: boolean;
  /** Called with the new tracking state. */
  onTrackingChange: (v: boolean) => void;
  /** Number of changes in the document. */
  count: number;
  /** 0-based index of the current change, -1 if the caret isn't on one. */
  current: number;
  /** Go to the previous change. */
  onPrevious: () => void;
  /** Go to the next change. */
  onNext: () => void;
  /** Accept the current change. */
  onAccept: () => void;
  /** Reject the current change. */
  onReject: () => void;
  /** Accept every change. */
  onAcceptAll: () => void;
  /** Reject every change. */
  onRejectAll: () => void;
  /** How changes are shown: all markup, simple, none or original. */
  markup: MarkupMode;
  /** Called with the new markup mode. */
  onMarkupChange: (m: MarkupMode) => void;
  /** Set when the document is locked for tracking (only an owner can turn it off). */
  locked?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

const MARKUP_LABEL: Record<MarkupMode, string> = { all: "All Markup", simple: "Simple Markup", none: "No Markup", original: "Original" };

/** The Review bar (Pages' "Track Changes" toolbar). */
export function ReviewBar({
  tracking,
  onTrackingChange,
  count,
  current,
  onPrevious,
  onNext,
  onAccept,
  onReject,
  onAcceptAll,
  onRejectAll,
  markup,
  onMarkupChange,
  locked,
  className,
}: ReviewBarProps) {
  const statusId = useId();
  const onChange = current >= 0;
  const all: MenuEntry[] = [
    { label: "Accept All Changes", disabled: !count, onSelect: onAcceptAll },
    { label: "Reject All Changes", disabled: !count, destructive: true, onSelect: onRejectAll },
  ];
  const markupItems: MenuEntry[] = [
    { type: "radio", value: markup, onValueChange: (v) => onMarkupChange(v as MarkupMode), options: (Object.keys(MARKUP_LABEL) as MarkupMode[]).map((k) => ({ value: k, label: MARKUP_LABEL[k] })) },
  ];
  return (
    <div className={cx("lk-reviewbar lk-glass", className)} role="toolbar" aria-label="Review" aria-describedby={statusId}>
      <Switch checked={tracking} onCheckedChange={onTrackingChange} disabled={locked && tracking} tone="green">
        Track Changes
      </Switch>
      <span className="lk-reviewbar__sep" aria-hidden="true" />
      <DropdownMenu items={markupItems}>
        <button type="button" className="lk-reviewbar__menu lk-focusable" aria-label={`Markup: ${MARKUP_LABEL[markup]}`}>
          {MARKUP_LABEL[markup]}
          <svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2.5 4 5 6.5 7.5 4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
      </DropdownMenu>
      <span className="lk-reviewbar__spacer" />
      <span id={statusId} className="lk-reviewbar__count" aria-live="polite">
        {count === 0 ? "No changes" : onChange ? `${current + 1} of ${count}` : `${count} ${count === 1 ? "change" : "changes"}`}
      </span>
      <span className="lk-reviewbar__nav">
        <Tooltip label="Previous change">
          <button type="button" className="lk-iconbtn lk-focusable" aria-label="Previous change" disabled={!count} onClick={onPrevious}>
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m12 5-5 5 5 5" /></svg>
          </button>
        </Tooltip>
        <Tooltip label="Next change">
          <button type="button" className="lk-iconbtn lk-focusable" aria-label="Next change" disabled={!count} onClick={onNext}>
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m8 5 5 5-5 5" /></svg>
          </button>
        </Tooltip>
      </span>
      <Button size="sm" variant="tinted" tone="green" magnetic={false} disabled={!onChange} onClick={onAccept}>Accept</Button>
      <Button size="sm" variant="tinted" tone="red" magnetic={false} disabled={!onChange} onClick={onReject}>Reject</Button>
      <DropdownMenu items={all} align="end">
        <button type="button" className="lk-iconbtn lk-focusable" aria-label="More review actions" disabled={!count}>
          <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><circle cx="5" cy="10" r="1.5" /><circle cx="10" cy="10" r="1.5" /><circle cx="15" cy="10" r="1.5" /></svg>
        </button>
      </DropdownMenu>
    </div>
  );
}

export interface ChangeCardProps {
  /** The tracked change: author, kind, text, time. */
  change: TrackedChange;
  /** Highlight the card (its change is selected). */
  active?: boolean;
  /** Called when the card is clicked (select the change in the text). */
  onSelect?: () => void;
  /** Called by Accept. */
  onAccept: () => void;
  /** Called by Reject. */
  onReject: () => void;
  /** Current time in ms, so previews and tests render the same every time (defaults to `Date.now()`). */
  now?: number;
  /** Extra class on the root element. */
  className?: string;
}

function describe(c: TrackedChange) {
  switch (c.kind) {
    case "insert":
      return "Added";
    case "delete":
      return "Deleted";
    case "replace":
      return "Replaced";
    default:
      return "Formatted";
  }
}

/** One change in the margin or the review list. */
export function ChangeCard({ change, active, onSelect, onAccept, onReject, now, className }: ChangeCardProps) {
  const what = describe(change);
  return (
    <div
      className={cx("lk-change", className)}
      data-active={active || undefined}
      data-kind={change.kind}
      role="group"
      aria-label={`${what} by ${change.author.name}`}
      onClick={(e) => {
        if (!(e.target as HTMLElement).closest("button")) onSelect?.();
      }}
    >
      <div className="lk-comment__head">
        <Avatar person={change.author} size={22} />
        <span className="lk-comment__who">
          <span className="lk-comment__name">{change.author.name}</span>
          <time className="lk-comment__time" dateTime={new Date(change.createdAt).toISOString()} title={fullTime(change.createdAt)}>
            {now ? relativeTime(change.createdAt, now) : fullTime(change.createdAt)}
          </time>
        </span>
        <Tooltip label="Accept">
          <button type="button" className="lk-iconbtn lk-focusable lk-change__ok" aria-label={`Accept: ${what.toLowerCase()}`} onClick={onAccept}>
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 10.5 3.2 3.2L15 7" /></svg>
          </button>
        </Tooltip>
        <Tooltip label="Reject">
          <button type="button" className="lk-iconbtn lk-focusable lk-change__no" aria-label={`Reject: ${what.toLowerCase()}`} onClick={onReject}>
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true"><path d="m6 6 8 8M14 6l-8 8" /></svg>
          </button>
        </Tooltip>
      </div>
      <p className="lk-change__body">
        <span className="lk-change__what">{what}</span>{" "}
        {change.kind === "format" ? (
          <span>{change.detail}</span>
        ) : change.kind === "replace" ? (
          <>
            <del className="lk-del">{clip(change.oldText)}</del> → <ins className="lk-ins">{clip(change.text)}</ins>
          </>
        ) : change.kind === "delete" ? (
          <del className="lk-del">{clip(change.text)}</del>
        ) : (
          <ins className="lk-ins">{clip(change.text)}</ins>
        )}
      </p>
    </div>
  );
}

function clip(s = "") {
  const t = s.replace(/\s+/g, " ").trim();
  if (!t) return "¶";
  return t.length > 80 ? `“${t.slice(0, 79)}…”` : `“${t}”`;
}
