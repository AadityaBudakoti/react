import { useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { haptic, springs } from "@aadi-ui/core";
import { inertAttr, useControllableState } from "../hooks";
import { useReducedMotion } from "../provider";
import { cx } from "../utils";
import "./actions.css";

export interface PeelRevealProps {
  /** The cover that peels away. */
  children: ReactNode;
  /** What is underneath (a coupon code, a prize, an answer). */
  content: ReactNode;
  /** Accessible name of the corner ("Reveal coupon"). */
  label: string;
  /** Whether it is peeled off (controlled). */
  open?: boolean;
  /** Initial state when uncontrolled. */
  defaultOpen?: boolean;
  /** Called when it is peeled off or put back. */
  onOpenChange?: (open: boolean) => void;
  /** Size of the resting curl in px. Default 34. */
  curl?: number;
  /** CSS background of the back of the sheet. */
  back?: string;
  className?: string;
  style?: CSSProperties;
}

/**
 * A sheet you peel from its bottom corner to see what's under it. The fold is exact
 * geometry (the flap is the corner mirrored across the crease), so it looks right at any size.
 */
export function PeelReveal({ children, content, label, open: openProp, defaultOpen = false, onOpenChange, curl = 34, back, className, style }: PeelRevealProps) {
  const [open, setOpen] = useControllableState(openProp, defaultOpen, onOpenChange, "PeelReveal");
  const reduced = useReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 320, h: 180 });
  const s = useMotionValue(open ? 9999 : curl);
  const drag = useRef(false);
  const moved = useRef(false);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const m = () => setBox({ w: el.offsetWidth, h: el.offsetHeight });
    m();
    const ro = new ResizeObserver(m);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const { w, h } = box;
  useEffect(() => {
    const to = open ? w + h : curl;
    if (reduced || s.get() > w + h) return s.set(to);
    const c = animate(s, to, open ? { duration: 0.55, ease: [0.4, 0, 0.2, 1] } : { type: "spring", ...springs.surface });
    return () => c.stop();
  }, [open, w, h, curl, reduced, s]);

  // Crease is the line x + y = k. The cover keeps the side nearer the top-left corner.
  const clip = useTransform(s, (v) => `polygon(0 0, ${w + h - v}px 0, 0 ${w + h - v}px)`);
  const flap = useTransform(s, (v) => `translate(${w - v}px, ${h - v}px)`);
  const width = useTransform(s, (v) => Math.max(0, v));

  const move = (e: PointerEvent) => {
    if (!drag.current) return;
    const r = root.current!.getBoundingClientRect();
    // The dragged corner tip sits at (w - s, h - s): average both axes.
    const v = (r.right - e.clientX + (r.bottom - e.clientY)) / 2;
    if (Math.abs(v - s.get()) > 4) moved.current = true;
    s.set(Math.max(8, Math.min(w + h, v)));
  };
  const up = () => {
    if (!drag.current) return;
    drag.current = false;
    if (s.get() > Math.min(w, h) * 0.6) { haptic("success"); setOpen(true); }
    else if (moved.current) animate(s, curl, { type: "spring", ...springs.surface });
  };
  return (
    <div ref={root} className={cx("lk-peel", className)} style={style}>
      <div className="lk-peel__under" {...inertAttr(!open)} aria-hidden={!open || undefined}>{content}</div>
      <motion.div className="lk-peel__cover" style={{ clipPath: clip }} {...inertAttr(open)} aria-hidden={open || undefined}>{children}</motion.div>
      <motion.span className="lk-peel__flap" style={{ transform: flap, width, height: width, ...(back ? { "--_back": back } : null) } as never} aria-hidden="true" />
      {!open && (
        <button
          type="button"
          className="lk-peel__corner lk-focusable"
          aria-label={label}
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* synthetic pointers */ }
            drag.current = true;
            moved.current = false;
          }}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          onClick={() => !moved.current && setOpen(true)}
        />
      )}
      <span className="lk-sr-only" role="status">{open ? "Revealed" : ""}</span>
    </div>
  );
}
