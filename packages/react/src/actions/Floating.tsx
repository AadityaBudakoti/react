import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { AnimatePresence, motion } from "motion/react";
import { haptic, prefersReducedMotion, springs, type Tone } from "@aadi-ui/core";
import { useControllableState } from "../hooks";
import { useReducedMotion } from "../provider";
import { cx } from "../utils";
import { G, Glyph } from "./shared";
import "./actions.css";

export interface FloatingAction {
  /** Stable id. */
  id: string;
  /** Text beside the button, and its accessible name. */
  label: string;
  icon: ReactNode;
  onSelect: () => void;
  /** Colour family of the small button. Default: plain surface. */
  tone?: Tone;
  disabled?: boolean;
}

export interface FloatingActionsProps {
  /** Accessible name of the main button ("Create"). */
  label: string;
  /** Actions, nearest to the button first. With one action the button runs it directly. */
  actions: FloatingAction[];
  /** Icon of the main button. Default: a plus that turns into a cross. */
  icon?: ReactNode;
  /** Text next to the icon at rest (an extended button). */
  text?: string;
  /** Whether the actions show (controlled). */
  open?: boolean;
  /** Initial open state when uncontrolled. */
  defaultOpen?: boolean;
  /** Called when it opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** Colour family of the main button. Default "blue". */
  tone?: Tone;
  /** "fixed" sits over the page (default); "absolute" sits in the nearest positioned parent. */
  position?: "fixed" | "absolute" | "static";
  /** Corner. Follows the reading direction. Default "end". */
  side?: "start" | "end";
  className?: string;
  style?: CSSProperties;
}

/** Floating button that fans out into a few labelled actions. */
export function FloatingActions({ label, actions, icon, text, open: openProp, defaultOpen = false, onOpenChange, tone = "blue", position = "fixed", side = "end", className, style }: FloatingActionsProps) {
  const [open, setOpen] = useControllableState(openProp, defaultOpen, onOpenChange, "FloatingActions");
  const reduced = useReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const main = useRef<HTMLButtonElement>(null);
  const id = useId();
  const single = actions.length === 1 ? actions[0]! : null;

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open, setOpen]);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape" && open) {
      e.stopPropagation();
      setOpen(false);
      main.current?.focus();
      return;
    }
    if (single || !["ArrowUp", "ArrowDown", "Home", "End"].includes(e.key)) return;
    e.preventDefault();
    if (!open) setOpen(true);
    requestAnimationFrame(() => {
      // Visual order: last action on top, main button at the bottom.
      const els = Array.from(root.current?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)") ?? []);
      const i = els.indexOf(document.activeElement as HTMLButtonElement);
      const to = e.key === "Home" ? 0 : e.key === "End" ? els.length - 1 : e.key === "ArrowUp" ? i - 1 : i + 1;
      els[(to + els.length) % els.length]?.focus();
    });
  };

  return (
    <div ref={root} className={cx("lk-fab", className)} data-position={position} data-side={side} style={style} onKeyDown={onKeyDown}>
      <AnimatePresence>
        {open && !single && (
          <ul id={id} className="lk-fab__list" key="list">
            {[...actions].reverse().map((a, r) => {
              const i = actions.length - 1 - r;
              return (
                <motion.li
                  key={a.id}
                  className="lk-fab__item"
                  initial={reduced ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.8 }}
                  animate={{ opacity: 1, y: 0, scale: 1, transition: reduced ? { duration: 0 } : { type: "spring", ...springs.glide, delay: i * 0.035 } }}
                  exit={{ opacity: 0, scale: reduced ? 1 : 0.85, y: reduced ? 0 : 8, transition: { duration: reduced ? 0 : 0.12 } }}
                >
                  <button type="button" className="lk-fab__action lk-focusable" disabled={a.disabled} onClick={() => { setOpen(false); main.current?.focus(); a.onSelect(); }}>
                    <span className="lk-fab__label lk-glass">{a.label}</span>
                    <span className="lk-fab__dot" data-tone={a.tone} data-plain={!a.tone || undefined} aria-hidden="true">{a.icon}</span>
                  </button>
                </motion.li>
              );
            })}
          </ul>
        )}
      </AnimatePresence>
      <motion.button
        ref={main}
        type="button"
        className="lk-fab__main lk-focusable"
        data-tone={tone}
        data-extended={text ? true : undefined}
        aria-label={label}
        aria-expanded={single ? undefined : open}
        aria-controls={single || !open ? undefined : id}
        whileTap={reduced ? undefined : { scale: 0.94 }}
        onClick={() => {
          haptic("light");
          if (single) single.onSelect();
          else setOpen(!open);
        }}
      >
        <span className="lk-fab__icon" data-open={open && !icon ? true : undefined}>{icon ?? <Glyph d={G.plus} size={24} sw={2.2} />}</span>
        {text && <span>{text}</span>}
      </motion.button>
    </div>
  );
}

export interface ScrollToTopProps {
  /** Scroll container. Default: the page. */
  target?: RefObject<HTMLElement | null>;
  /** Show after this many px. Default 320. */
  threshold?: number;
  /** Ring that fills with how far down you are. Default true. */
  showProgress?: boolean;
  /** Default "Back to top". */
  label?: string;
  /** "fixed" (default) or "absolute" inside a positioned parent. */
  position?: "fixed" | "absolute";
  className?: string;
  style?: CSSProperties;
}

/** Appears once you've scrolled down, with a ring showing how far. Moves focus to the top as well. */
export function ScrollToTop({ target, threshold = 320, showProgress = true, label = "Back to top", position = "fixed", className, style }: ScrollToTopProps) {
  const [show, setShow] = useState(false);
  const ring = useRef<SVGCircleElement>(null);
  useEffect(() => {
    const el = target?.current ?? null;
    const src: HTMLElement | Window = el ?? window;
    let raf = 0;
    const read = () => {
      raf = 0;
      const box = el ?? document.documentElement;
      const y = el ? el.scrollTop : window.scrollY;
      const max = box.scrollHeight - box.clientHeight;
      setShow(y > threshold);
      if (ring.current) ring.current.style.strokeDashoffset = String(1 - (max > 0 ? Math.min(1, Math.max(0, y / max)) : 0));
    };
    const on = () => { raf ||= requestAnimationFrame(read); };
    read();
    src.addEventListener("scroll", on, { passive: true });
    return () => { src.removeEventListener("scroll", on); cancelAnimationFrame(raf); };
  }, [target, threshold]);
  return (
    <button
      type="button"
      className={cx("lk-totop lk-glass lk-focusable", className)}
      data-position={position}
      data-show={show || undefined}
      tabIndex={show ? undefined : -1}
      aria-hidden={show ? undefined : true}
      aria-label={label}
      style={style}
      onClick={() => {
        const el = target?.current ?? null;
        (el ?? window).scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
        const f = el ?? document.querySelector<HTMLElement>("main, h1") ?? document.body;
        if (!f.hasAttribute("tabindex")) f.setAttribute("tabindex", "-1");
        f.focus({ preventScroll: true });
      }}
    >
      {showProgress && (
        <svg className="lk-totop__ring" viewBox="0 0 44 44" aria-hidden="true"><circle ref={ring} cx="22" cy="22" r="20.5" pathLength={1} /></svg>
      )}
      <Glyph d={G.up} size={20} sw={2.2} />
    </button>
  );
}
