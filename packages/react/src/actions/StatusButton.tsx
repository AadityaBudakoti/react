import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { haptic, type Tone } from "@aadi-ui/core";
import { useIsoLayoutEffect } from "../hooks";
import { useReducedMotion } from "../provider";
import { cx } from "../utils";
import type { ButtonSize } from "../button/Button";
import { G, Glyph, isPromise, useAlive } from "./shared";
import "./actions.css";

export type ActionStatus = "idle" | "loading" | "success" | "error";

export interface StatusButtonProps {
  /** Text at rest ("Save changes"). */
  children: ReactNode;
  /** Icon at rest. */
  icon?: ReactNode;
  /** Current status (controlled). Leave out to let `onAction` drive it. */
  status?: ActionStatus;
  /** Runs on press. Return a promise and the button follows it: loading, then success or error. */
  onAction?: () => void | Promise<unknown>;
  /** Text while working. Default "Working…". */
  loadingLabel?: string;
  /** Text on success. Default "Done". */
  successLabel?: string;
  /** Text on failure. Default "Try again". */
  errorLabel?: string;
  /** Ms before success goes back to rest (uncontrolled). 0 keeps it. Default 1800. */
  resetAfter?: number;
  /** Colour family at rest. Default "blue". */
  tone?: Tone;
  /** Default "md". */
  size?: ButtonSize;
  type?: "button" | "submit";
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
}

/** One button that tells the whole story: rest, working, done or failed. Its width glides to each label. */
export function StatusButton({ children, icon, status: controlled, onAction, loadingLabel = "Working…", successLabel = "Done", errorLabel = "Try again", resetAfter = 1800, tone = "blue", size = "md", type = "button", disabled, className, style }: StatusButtonProps) {
  const [inner, setInner] = useState<ActionStatus>("idle");
  const status = controlled ?? inner;
  const reduced = useReducedMotion();
  const alive = useAlive();
  const row = useRef<HTMLSpanElement>(null);
  const [w, setW] = useState<number>();

  useIsoLayoutEffect(() => {
    const el = row.current;
    if (!el) return;
    const measure = () => setW(Math.ceil(el.offsetWidth));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [status]);

  useEffect(() => {
    if (status === "success") haptic("success");
    if (status === "error") haptic("error");
    if (controlled === undefined && status === "success" && resetAfter > 0) {
      const t = window.setTimeout(() => setInner("idle"), resetAfter);
      return () => window.clearTimeout(t);
    }
  }, [status, controlled, resetAfter]);

  const click = (e: MouseEvent) => {
    if (status === "loading") return e.preventDefault();
    const r = onAction?.();
    if (controlled !== undefined || !isPromise(r)) return;
    setInner("loading");
    r.then(() => alive.current && setInner("success"), () => alive.current && setInner("error"));
  };
  const view: Record<ActionStatus, [ReactNode, ReactNode]> = {
    idle: [icon, children],
    loading: [<span key="s" className="lk-act-spin" />, loadingLabel],
    success: [<Glyph key="c" d={G.check} sw={2.4} />, successLabel],
    error: [<Glyph key="x" d="M12 7v6M12 16.8h.01" sw={2.6} />, errorLabel],
  };
  const [glyph, text] = view[status];
  return (
    <button
      type={type}
      disabled={disabled}
      aria-disabled={status === "loading" || undefined}
      aria-busy={status === "loading" || undefined}
      data-tone={status === "success" ? "green" : status === "error" ? "red" : tone}
      data-size={size}
      data-status={status}
      className={cx("lk-status lk-focusable", className)}
      style={style}
      onClick={click}
    >
      <span className="lk-status__clip" style={w ? { width: w } : undefined}>
        <AnimatePresence initial={false}>
          <motion.span
            key={status}
            ref={row}
            className="lk-status__row"
            initial={reduced ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: -12 }}
            transition={{ duration: 0.22, ease: [0.3, 0.8, 0.2, 1] }}
          >
            {glyph && <span className="lk-status__icon" aria-hidden="true">{glyph}</span>}
            {text}
          </motion.span>
        </AnimatePresence>
      </span>
      <span className="lk-sr-only" role="status">{status === "idle" ? "" : text}</span>
    </button>
  );
}
