import { useEffect, useState } from "react";
import type { ReactElement } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Button, cx, useReducedMotion } from "@aadi-ui/react";
import "./collab.css";

export type ConnectionState =
  | { status: "online" }
  | { status: "offline"; pendingChanges?: number }
  | { status: "reconnecting"; retryAt: number; attempt?: number }
  | { status: "synced" }
  | { status: "conflict"; who?: string };

export interface ConnectionBannerProps {
  /** "offline", "reconnecting", "conflict" or "restored". */
  state: ConnectionState;
  /** Called when the user presses Try again; show the button only when you pass it. */
  onRetry?: () => void;
  /** Conflict: keep both versions (yours is saved as a copy), or take theirs. */
  onKeepMine?: () => void;
  /** Conflict: shows Use theirs and is called by it. */
  onUseTheirs?: () => void;
  /** Conflict: shows Review and is called by it. */
  onReview?: () => void;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Shows only when something is worth knowing: offline (edits are kept locally),
 * reconnecting (with a countdown), back in sync (briefly), or a conflict.
 * Announced politely; the conflict is announced assertively.
 */
export function ConnectionBanner({ state, onRetry, onKeepMine, onUseTheirs, onReview, className }: ConnectionBannerProps) {
  const reduced = useReducedMotion();
  const [now, setNow] = useState(() => Date.now());
  const [showSynced, setShowSynced] = useState(false);

  useEffect(() => {
    if (state.status !== "reconnecting") return;
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [state.status]);
  useEffect(() => {
    if (state.status !== "synced") return;
    setShowSynced(true);
    const t = window.setTimeout(() => setShowSynced(false), 2600);
    return () => window.clearTimeout(t);
  }, [state.status]);

  const visible = state.status === "offline" || state.status === "reconnecting" || state.status === "conflict" || (state.status === "synced" && showSynced);
  const secs = state.status === "reconnecting" ? Math.max(0, Math.ceil((state.retryAt - now) / 1000)) : 0;

  let icon: ReactElement;
  let text: string;
  let tone: "gray" | "orange" | "green" | "red";
  switch (state.status) {
    case "offline":
      icon = <path d="M3 3l14 14M6.2 7.4A4.5 4.5 0 0 0 5.5 16H14m2.8-1.6A3.5 3.5 0 0 0 14.5 8a5 5 0 0 0-6.6-2.9" />;
      text = state.pendingChanges ? `You’re offline. ${state.pendingChanges} ${state.pendingChanges === 1 ? "change is" : "changes are"} saved on this device and will sync when you’re back.` : "You’re offline. Changes are saved on this device and will sync when you’re back.";
      tone = "gray";
      break;
    case "reconnecting":
      icon = <path d="M16 10a6 6 0 1 1-1.8-4.3M16 3.5V6h-2.5" />;
      text = secs > 0 ? `Connection lost. Trying again in ${secs}s…` : "Reconnecting…";
      tone = "orange";
      break;
    case "conflict":
      icon = <path d="M10 3.5 17.5 16.5h-15zM10 8.5v3.5M10 14.3v.1" />;
      text = `${state.who ?? "Someone"} changed the same text while you were offline.`;
      tone = "red";
      break;
    default:
      icon = <path d="m5 10.5 3.2 3.2L15 7" />;
      text = "Back online. All changes synced.";
      tone = "green";
  }

  return (
    <AnimatePresence initial={false}>
      {visible && (
        <motion.div
          key="banner"
          className={cx("lk-conn", className)}
          data-tone={tone}
          role={state.status === "conflict" ? "alert" : "status"}
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: -8, height: 0 }}
          animate={reduced ? { opacity: 1 } : { opacity: 1, y: 0, height: "auto" }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, y: -6, height: 0 }}
          transition={{ type: "spring", stiffness: 480, damping: 40 }}
        >
          <div className="lk-conn__inner">
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" data-spin={state.status === "reconnecting" && secs === 0 ? "" : undefined}>
              {icon}
            </svg>
            <span className="lk-conn__text">{text}</span>
            {state.status === "reconnecting" && onRetry && (
              <Button size="sm" variant="plain" magnetic={false} onClick={onRetry}>Retry Now</Button>
            )}
            {state.status === "conflict" && (
              <span className="lk-conn__btns">
                {onReview && <Button size="sm" variant="plain" magnetic={false} onClick={onReview}>Review</Button>}
                {onUseTheirs && <Button size="sm" variant="tinted" tone="gray" magnetic={false} onClick={onUseTheirs}>Use Theirs</Button>}
                {onKeepMine && <Button size="sm" magnetic={false} onClick={onKeepMine}>Keep Both</Button>}
              </span>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
