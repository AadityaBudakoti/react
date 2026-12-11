import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { cx } from "@aadi-ui/react";
import "./mobile.css";

/**
 * Height of the on-screen keyboard (px), from the VisualViewport API. 0 on desktop
 * or when the keyboard is closed. Ignores small changes (URL bar collapsing).
 */
export function useKeyboardInset(threshold = 120): number {
  const [inset, setInset] = useState(0);
  useEffect(() => {
    const vv = typeof window !== "undefined" ? window.visualViewport : null;
    if (!vv) return;
    let raf = 0;
    const update = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const covered = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
        setInset(covered > threshold ? Math.round(covered) : 0);
      });
    };
    update();
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    return () => {
      cancelAnimationFrame(raf);
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
    };
  }, [threshold]);
  return inset;
}

export interface KeyboardToolbarProps {
  /** Buttons for the bar above the on-screen keyboard. */
  children: ReactNode;
  /**
   * Show only while the keyboard is open (default), or always. Pass `inset` to
   * position it yourself (e.g. in a simulator or a native wrapper).
   */
  mode?: "keyboard" | "always";
  /** Bottom offset in px (the keyboard height, from visualViewport). */
  inset?: number;
  /** Rendered at the trailing edge, outside the scroll area (e.g. "Done"). */
  trailing?: ReactNode;
  /** Position relative to the nearest positioned ancestor instead of the viewport. */
  contained?: boolean;
  /** Extra class on the root element. */
  className?: string;
  /** Accessible name, for when there is no visible label. */
  "aria-label"?: string;
}

/**
 * Formatting bar that rides on top of the on-screen keyboard (iOS/Android web).
 * Scrolls sideways when it doesn't fit, with fade edges; buttons never steal focus
 * from the text, so the keyboard stays open.
 */
export function KeyboardToolbar({ children, mode = "keyboard", inset, trailing, contained, className, ...rest }: KeyboardToolbarProps) {
  const auto = useKeyboardInset();
  const bottom = inset ?? auto;
  const show = mode === "always" || bottom > 0;
  if (!show) return null;
  return (
    <div
      role="toolbar"
      aria-label={rest["aria-label"] ?? "Formatting"}
      className={cx("lk-kbbar", contained && "lk-kbbar--contained", className)}
      style={{ bottom }}
      // Keep focus (and the keyboard) in the editor.
      onPointerDown={(e) => {
        if ((e.target as HTMLElement).closest("button")) e.preventDefault();
      }}
      onKeyDown={(e) => {
        const btns = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>("button:not(:disabled)"));
        const i = btns.indexOf(document.activeElement as HTMLButtonElement);
        if (i < 0) return;
        const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (!d) return;
        e.preventDefault();
        btns[(i + d + btns.length) % btns.length]?.focus();
      }}
    >
      <div className="lk-kbbar__scroll">{children}</div>
      {trailing && <div className="lk-kbbar__trail">{trailing}</div>}
    </div>
  );
}

export interface KeyboardToolbarButtonProps {
  /** Accessible name. */
  label: string;
  /** Icon. */
  icon: ReactNode;
  /** Toggle state (aria-pressed); leave undefined for a plain button. */
  pressed?: boolean;
  /** Called when pressed. */
  onClick?: () => void;
  /** Disables the control: not focusable or clickable, shown dimmed. */
  disabled?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

export function KeyboardToolbarButton({ label, icon, pressed, onClick, disabled, className }: KeyboardToolbarButtonProps) {
  return (
    <button type="button" className={cx("lk-kbbar__btn", className)} aria-label={label} aria-pressed={pressed} disabled={disabled} onClick={onClick}>
      {icon}
    </button>
  );
}
