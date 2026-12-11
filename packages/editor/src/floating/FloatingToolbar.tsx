import { useEffect, useRef, type ReactNode } from "react";
import { AnchoredPopover, cx } from "@aadi-ui/react";
import "./floating.css";

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface FloatingToolbarProps {
  /** Viewport rect of the selection (e.g. range.getBoundingClientRect()). null hides it. */
  rect: Rect | null;
  /** Whether it is shown (controlled). */
  open: boolean;
  /** Toolbar buttons. */
  children: ReactNode;
  /** Keyboard shortcut that moves focus into the toolbar. Default Alt+F10 (Word/Docs convention). */
  focusShortcut?: { key: string; altKey?: boolean; shiftKey?: boolean };
  /** Esc inside the toolbar: return focus to the document. */
  onEscape?: () => void;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Compact formatting bar over a text selection. Never steals focus from the document,
 * flips below the selection near the top of the screen, and hides when the selection
 * scrolls out of view.
 */
export function FloatingToolbar({ rect, open, children, focusShortcut = { key: "F10", altKey: true }, onEscape, className }: FloatingToolbarProps) {
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === focusShortcut.key && !!e.altKey === !!focusShortcut.altKey && !!e.shiftKey === !!focusShortcut.shiftKey) {
        e.preventDefault();
        bar.current?.querySelector<HTMLElement>("button:not(:disabled)")?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, focusShortcut.key, focusShortcut.altKey, focusShortcut.shiftKey]);

  const offscreen = !!rect && (rect.y + rect.height < 0 || rect.y > (typeof window !== "undefined" ? window.innerHeight : 0));

  return (
    <AnchoredPopover rect={rect} open={open && !offscreen} side="top" label="Text formatting" className={cx("lk-floating", className)}>
      <div
        ref={bar}
        role="toolbar"
        aria-label="Text formatting"
        className="lk-floating__bar"
        onKeyDown={(e) => {
          // Arrow keys move between buttons (toolbar pattern); Esc goes back to the text.
          const items = Array.from(bar.current?.querySelectorAll<HTMLElement>("button:not(:disabled)") ?? []);
          const i = items.indexOf(document.activeElement as HTMLElement);
          if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
            e.preventDefault();
            const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
            const dir = (e.key === "ArrowRight") !== rtl ? 1 : -1;
            items[(i + dir + items.length) % items.length]?.focus();
          } else if (e.key === "Escape") {
            e.preventDefault();
            onEscape?.();
          }
        }}
        // Clicking a button must not collapse the document selection.
        onMouseDown={(e) => e.preventDefault()}
      >
        {children}
      </div>
    </AnchoredPopover>
  );
}
