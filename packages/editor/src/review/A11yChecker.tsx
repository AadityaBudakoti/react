import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Button, SegmentedControl, cx, useReducedMotion } from "@aadi-ui/react";
import "./review.css";

export type IssueSeverity = "error" | "warning" | "tip";

export interface A11yIssue {
  id: string;
  severity: IssueSeverity;
  /** "Missing alt text" */
  title: string;
  /** Where it is: "Image on page 2", "Table 1". */
  location?: string;
  /** Why it matters and how to fix it. */
  description?: string;
  /** Label for the one-click fix ("Add alt text…", "Mark as decorative"). */
  fixLabel?: string;
}

export interface A11yCheckerProps {
  /** Problems found: kind, message, where. */
  issues: A11yIssue[];
  /** Scroll to and select the problem in the document. */
  onGoTo: (id: string) => void;
  /** Shows Fix on fixable issues and is called by it. */
  onFix?: (id: string) => void;
  /** Shows Ignore and is called by it. */
  onIgnore?: (id: string) => void;
  /** Re-run the check. */
  onRecheck?: () => void;
  /** Shows progress while checking. */
  checking?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

const SEV_LABEL: Record<IssueSeverity, string> = { error: "Errors", warning: "Warnings", tip: "Tips" };

function SevIcon({ s }: { s: IssueSeverity }) {
  if (s === "error")
    return (
      <svg viewBox="0 0 20 20" className="lk-issue__icon" data-sev="error" aria-hidden="true">
        <circle cx="10" cy="10" r="8" fill="currentColor" />
        <path d="M10 5.8v5M10 13.7v.1" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  if (s === "warning")
    return (
      <svg viewBox="0 0 20 20" className="lk-issue__icon" data-sev="warning" aria-hidden="true">
        <path d="M10 2.6 18.2 17H1.8z" fill="currentColor" strokeLinejoin="round" stroke="currentColor" strokeWidth="1.5" />
        <path d="M10 7.5v4.2M10 14.3v.1" stroke="#1d1d1f" strokeWidth="1.9" strokeLinecap="round" />
      </svg>
    );
  return (
    <svg viewBox="0 0 20 20" className="lk-issue__icon" data-sev="tip" aria-hidden="true">
      <circle cx="10" cy="10" r="8" fill="currentColor" />
      <path d="M10 9v5M10 6.2v.1" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/** Accessibility checker panel: issues by severity, each with Go To and a fix. */
export function A11yChecker({ issues, onGoTo, onFix, onIgnore, onRecheck, checking, className }: A11yCheckerProps) {
  const reduced = useReducedMotion();
  const [filter, setFilter] = useState<"all" | IssueSeverity>("all");
  const [open, setOpen] = useState<string | null>(null);
  const counts = useMemo(() => {
    const c = { error: 0, warning: 0, tip: 0 };
    for (const i of issues) c[i.severity]++;
    return c;
  }, [issues]);
  const shown = issues.filter((i) => filter === "all" || i.severity === filter);
  const order: IssueSeverity[] = ["error", "warning", "tip"];

  const summary = issues.length === 0 ? "No issues found" : order.filter((s) => counts[s]).map((s) => `${counts[s]} ${counts[s] === 1 ? SEV_LABEL[s].slice(0, -1).toLowerCase() : SEV_LABEL[s].toLowerCase()}`).join(", ");

  return (
    <div className={cx("lk-a11y", className)}>
      <div className="lk-a11y__head">
        <h2 className="lk-versions__title">Accessibility</h2>
        {onRecheck && (
          <Button size="sm" variant="plain" magnetic={false} loading={checking} loadingLabel="Checking" onClick={onRecheck}>
            Check Again
          </Button>
        )}
      </div>
      <p className="lk-a11y__summary" role="status">{checking ? "Checking…" : summary}</p>
      {issues.length > 0 && (
        <div className="lk-a11y__filter">
          <SegmentedControl
            size="sm"
            block
            aria-label="Show"
            value={filter}
            onValueChange={setFilter}
            options={[
              { value: "all", label: `All ${issues.length}` },
              ...order.map((s) => ({ value: s, label: `${SEV_LABEL[s]} ${counts[s]}`, disabled: !counts[s] })),
            ]}
          />
        </div>
      )}
      {issues.length === 0 && !checking ? (
        <div className="lk-a11y__empty">
          <svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="none" stroke="currentColor" strokeWidth="2.4" /><path d="m12.5 20.5 5 5 10-11" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
          <p>Everything looks good. People using screen readers, keyboards and zoom should be able to read this document.</p>
        </div>
      ) : (
        <ul className="lk-a11y__list" aria-label="Issues">
          {shown.map((i) => {
            const expanded = open === i.id;
            return (
              <li key={i.id} className="lk-issue" data-sev={i.severity}>
                <button
                  type="button"
                  className="lk-issue__row lk-focusable"
                  aria-expanded={expanded}
                  onClick={() => setOpen(expanded ? null : i.id)}
                >
                  <SevIcon s={i.severity} />
                  <span className="lk-issue__text">
                    <span className="lk-issue__title">
                      <span className="lk-sr-only">{SEV_LABEL[i.severity].slice(0, -1)}: </span>
                      {i.title}
                    </span>
                    {i.location && <span className="lk-issue__loc">{i.location}</span>}
                  </span>
                  <svg viewBox="0 0 10 10" className="lk-issue__chev" data-open={expanded || undefined} aria-hidden="true"><path d="M3.5 2 7 5 3.5 8" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </button>
                <AnimatePresence initial={false}>
                  {expanded && (
                    <motion.div
                      className="lk-issue__clip"
                      initial={reduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
                      animate={reduced ? { opacity: 1 } : { height: "auto", opacity: 1 }}
                      exit={reduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
                      transition={{ type: "spring", stiffness: 500, damping: 42 }}
                    >
                      <div className="lk-issue__more">
                        {i.description && <p>{i.description}</p>}
                        <div className="lk-issue__btns">
                          <Button size="sm" variant="tinted" tone="gray" magnetic={false} onClick={() => onGoTo(i.id)}>Go To</Button>
                          {onFix && i.fixLabel && (
                            <Button size="sm" variant="tinted" magnetic={false} onClick={() => onFix(i.id)}>{i.fixLabel}</Button>
                          )}
                          {onIgnore && (
                            <Button size="sm" variant="plain" magnetic={false} onClick={() => onIgnore(i.id)}>Ignore</Button>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
