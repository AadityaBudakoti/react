import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AnchoredPopover, cx } from "@aadi-ui/react";
import type { Rect } from "../floating/FloatingToolbar";
import "./slash.css";

export interface SlashItem {
  id: string;
  title: string;
  description?: string;
  icon?: ReactNode;
  keywords?: string[];
  group?: string;
}

export interface SlashMenuProps {
  /** Whether it is shown (controlled). */
  open: boolean;
  /** Caret rectangle to anchor under. */
  rect: Rect | null;
  /** Text typed after the "/" (the editor owns the text; this menu only reads it). */
  query: string;
  /** Commands to filter: title, description, icon, keywords. */
  items: SlashItem[];
  /** Called with the chosen command (Enter or click). */
  onSelect: (item: SlashItem) => void;
  /** Called with `false` when the user dismisses it (close button, Escape, backdrop). */
  onOpenChange?: (open: boolean) => void;
  /**
   * Old name for `onOpenChange`; still works.
   * @deprecated Use `onOpenChange`.
   */
  onClose?: () => void;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Insert menu opened by typing "/". Focus stays in the document: the menu listens for
 * ↑ ↓ Enter Tab Esc while open and stops them reaching the editor.
 */
export function SlashMenu({ open, rect, query, items, onSelect, onOpenChange, onClose: onCloseDeprecated, className }: SlashMenuProps) {
  const onClose = useCallback(() => (onOpenChange ? onOpenChange(false) : onCloseDeprecated?.()), [onOpenChange, onCloseDeprecated]);
  const [active, setActive] = useState(0);
  const list = useRef<HTMLDivElement>(null);
  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items
      .map((it) => {
        const hay = [it.title, ...(it.keywords ?? [])].map((s) => s.toLowerCase());
        const score = hay.some((h) => h.startsWith(q)) ? 2 : hay.some((h) => h.includes(q)) ? 1 : 0;
        return { it, score };
      })
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((r) => r.it);
  }, [items, query]);

  useEffect(() => setActive(0), [query, open]);
  useEffect(() => {
    list.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  // Capture-phase listener so the editor never sees navigation keys while the menu is open.
  const latest = useRef({ results, active, onSelect, onClose });
  latest.current = { results, active, onSelect, onClose };
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.isComposing) return;
      const { results, active, onSelect, onClose } = latest.current;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        if (!results.length) return;
        e.preventDefault();
        e.stopPropagation();
        setActive((a) => (a + (e.key === "ArrowDown" ? 1 : -1) + results.length) % results.length);
      } else if (e.key === "Enter" || e.key === "Tab") {
        const it = results[active];
        if (!it) return;
        e.preventDefault();
        e.stopPropagation();
        onSelect(it);
      } else if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open]);

  // Typing more and more with no match: close, like Notion, so typing "/usr/bin" just works.
  useEffect(() => {
    if (open && results.length === 0 && query.length > 3) onClose();
  }, [open, results.length, query, onClose]);

  const current = results[active];
  return (
    <AnchoredPopover rect={rect} open={open} side="bottom" align="start" label="Insert" className={cx("lk-slash", className)}>
      <div ref={list} className="lk-slash__list" role="listbox" aria-label="Insert">
        {results.length === 0 && <p className="lk-slash__empty">No results</p>}
        {results.map((it, i) => {
          const showGroup = it.group && it.group !== results[i - 1]?.group;
          return (
            <div key={it.id}>
              {showGroup && <div className="lk-slash__group" aria-hidden="true">{it.group}</div>}
              <div
                role="option"
                aria-selected={i === active}
                data-index={i}
                data-active={i === active || undefined}
                className="lk-slash__item"
                onPointerMove={() => i !== active && setActive(i)}
                onMouseDown={(e) => e.preventDefault()} // keep the caret in the document
                onClick={() => onSelect(it)}
              >
                <span className="lk-slash__icon" aria-hidden="true">{it.icon}</span>
                <span className="lk-slash__text">
                  <span className="lk-slash__title">{it.title}</span>
                  {it.description && <span className="lk-slash__desc">{it.description}</span>}
                </span>
              </div>
            </div>
          );
        })}
      </div>
      {/* Focus stays in the editor, so announce the highlighted option ourselves. */}
      <div className="lk-sr-only" aria-live="polite">
        {open && current ? `${current.title}, ${active + 1} of ${results.length}` : open ? "No results" : ""}
      </div>
    </AnchoredPopover>
  );
}
