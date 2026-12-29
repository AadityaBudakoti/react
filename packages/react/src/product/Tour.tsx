import { useCallback, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { prefersReducedMotion, springs } from "@aadi-ui/core";
import { useControllableState, useIsoLayoutEffect } from "../hooks";
import { useReducedMotion } from "../provider";
import { cx } from "../utils";
import { Button } from "../button/Button";
import { FOCUSABLE, useMounted } from "../shell/internal";
import "./product.css";

export interface TourStep {
  /** What to point at: a CSS selector or a ref. Leave out for a card in the middle. */
  target?: string | { current: Element | null };
  title: string;
  content: ReactNode;
  /** Space around the target in px. Default 8. */
  padding?: number;
}
export interface TourProps {
  steps: TourStep[];
  /** Whether it shows (controlled). */
  open: boolean;
  /** Called with false when it is finished, skipped or closed with Escape. */
  onOpenChange: (open: boolean) => void;
  /** Current step (controlled). */
  step?: number;
  /** Called when the step changes. */
  onStepChange?: (step: number) => void;
  /** Called only when the last step is finished, so you can stop offering the tour. */
  onFinish?: () => void;
  /** Button texts. */
  labels?: { next?: string; back?: string; skip?: string; done?: string };
  className?: string;
}
interface Box { x: number; y: number; w: number; h: number; r: number }

/** Guided tour: a spotlight glides from one part of the screen to the next with a short note beside it. */
export function Tour({ steps, open, onOpenChange, step, onStepChange, onFinish, labels, className }: TourProps) {
  const [i, setI] = useControllableState(step, 0, onStepChange, "Tour");
  const mounted = useMounted();
  const reduced = useReducedMotion();
  const [box, setBox] = useState<Box | null>(null);
  const [pos, setPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const card = useRef<HTMLDivElement>(null);
  const back = useRef<Element | null>(null);
  const id = useId();
  const s = steps[Math.min(i, steps.length - 1)];
  const el = useCallback((): Element | null => (!s?.target ? null : typeof s.target === "string" ? document.querySelector(s.target) : s.target.current), [s]);

  const measure = useCallback(() => {
    const t = el(), c = card.current;
    if (!c) return;
    const vw = window.innerWidth, vh = window.innerHeight, cw = c.offsetWidth, ch = c.offsetHeight, m = 12;
    if (!t) { setBox(null); setPos({ x: (vw - cw) / 2, y: (vh - ch) / 2 }); return; }
    const r = t.getBoundingClientRect(), p = s!.padding ?? 8;
    const b = { x: r.left - p, y: r.top - p, w: r.width + p * 2, h: r.height + p * 2, r: Math.min(22, (parseFloat(getComputedStyle(t).borderTopLeftRadius) || 8) + p) };
    setBox((o) => (o && Math.abs(o.x - b.x) + Math.abs(o.y - b.y) + Math.abs(o.w - b.w) + Math.abs(o.h - b.h) < 0.5 ? o : b));
    // Below, above, then beside: the first that fits.
    let x = b.x + b.w / 2 - cw / 2, y = b.y + b.h + m;
    if (y + ch > vh - m) y = b.y - ch - m;
    if (y < m) { y = Math.min(Math.max(m, b.y + b.h / 2 - ch / 2), vh - ch - m); x = b.x + b.w + m + cw < vw ? b.x + b.w + m : b.x - cw - m; }
    setPos({ x: Math.min(Math.max(m, x), vw - cw - m), y: Math.min(Math.max(m, y), vh - ch - m) });
  }, [el, s]);

  // A layout effect declared before the one that focuses the card, so it sees the real trigger.
  useIsoLayoutEffect(() => {
    if (!open) return;
    back.current = document.activeElement;
    return () => (back.current as HTMLElement | null)?.focus?.();
  }, [open]);
  useIsoLayoutEffect(() => {
    if (!open || !mounted) return;
    const t = el();
    t?.scrollIntoView({ block: "center", inline: "nearest", behavior: prefersReducedMotion() ? "auto" : "smooth" });
    measure();
    card.current?.focus({ preventScroll: true });
    // Follows its target while the page scrolls or reflows.
    let raf = 0;
    const loop = () => { measure(); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [open, i, mounted, el, measure]);

  if (!mounted || !s) return null;
  const last = i >= steps.length - 1;
  const close = () => { onOpenChange(false); setI(0); };
  const next = () => { if (last) { onFinish?.(); close(); } else setI(i + 1); };
  const theme = typeof document !== "undefined" ? el()?.closest("[data-lk-theme]")?.getAttribute("data-lk-theme") ?? undefined : undefined;
  const glide = reduced ? { duration: 0 } : { type: "spring" as const, ...springs.surface };
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className={cx("lk-tour", className)}
          data-lk-theme={theme}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduced ? 0 : 0.18 }}
          onKeyDown={(e) => {
            if (e.key === "Escape") { e.stopPropagation(); close(); }
            else if (e.key === "Tab") {
              const f = Array.from(card.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []);
              const a = document.activeElement;
              if (e.shiftKey ? a === f[0] || a === card.current : a === f[f.length - 1]) { e.preventDefault(); (e.shiftKey ? f[f.length - 1] : f[0])?.focus(); }
            }
          }}
        >
          <motion.div className="lk-tour__hole" initial={false} animate={box ? { x: box.x, y: box.y, width: box.w, height: box.h, borderRadius: box.r } : { x: window.innerWidth / 2, y: window.innerHeight / 2, width: 0, height: 0, borderRadius: 0 }} transition={glide} aria-hidden="true" />
          <motion.div ref={card} role="dialog" aria-modal="true" aria-labelledby={`${id}-t`} aria-describedby={`${id}-c`} tabIndex={-1} className="lk-tour__card" initial={false} animate={{ x: pos.x, y: pos.y }} transition={glide}>
            <h2 id={`${id}-t`}>{s.title}</h2>
            <div id={`${id}-c`} className="lk-tour__body">{s.content}</div>
            <div className="lk-tour__foot">
              <span className="lk-tour__dots" role="img" aria-label={`Step ${i + 1} of ${steps.length}`}>{steps.map((_, k) => <i key={k} data-on={k === i || undefined} />)}</span>
              {i > 0 ? <Button size="sm" variant="plain" onClick={() => setI(i - 1)}>{labels?.back ?? "Back"}</Button> : !last && <Button size="sm" variant="plain" onClick={close}>{labels?.skip ?? "Skip"}</Button>}
              <Button size="sm" magnetic={false} onClick={next}>{last ? labels?.done ?? "Done" : labels?.next ?? "Next"}</Button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
