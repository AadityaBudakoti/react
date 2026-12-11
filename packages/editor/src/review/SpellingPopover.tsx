import { useEffect, useRef } from "react";
import { AnchoredPopover, cx } from "@aadi-ui/react";
import type { Rect } from "../floating/FloatingToolbar";
import "./review.css";

export interface SpellingPopoverProps {
  /** Whether it is shown (controlled). */
  open: boolean;
  /** Called with the new open state; `false` when it is dismissed (close button, Escape, backdrop). */
  onOpenChange: (open: boolean) => void;
  /** Rect of the misspelled word. */
  rect: Rect | null;
  /** The misspelled word. */
  word: string;
  /** Best first. Show at most 5; an empty list says "No suggestions". */
  suggestions: string[];
  /** Called with the suggestion chosen. */
  onReplace: (suggestion: string) => void;
  /** Shows Ignore and is called by it. */
  onIgnore?: () => void;
  /** Shows Add to dictionary and is called by it. */
  onAddToDictionary?: () => void;
  /** "spelling" (red squiggle) or "grammar" (blue double underline). */
  kind?: "spelling" | "grammar";
  /** Grammar only: a short explanation ("Use 'an' before a vowel sound"). */
  message?: string;
  /**
   * Move focus into the popover. Do this when it was opened from the keyboard
   * (context-menu key / Shift+F10); keep focus in the document for mouse clicks.
   */
  focusOnOpen?: boolean;
  /** Called after any action, so you can return focus to the document. */
  onDone?: () => void;
  /** Extra class on the root element. */
  className?: string;
}

/** Spelling & grammar suggestion popover, anchored to the flagged word. */
export function SpellingPopover({
  open,
  onOpenChange,
  rect,
  word,
  suggestions,
  onReplace,
  onIgnore,
  onAddToDictionary,
  kind = "spelling",
  message,
  focusOnOpen,
  onDone, className
}: SpellingPopoverProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const shown = suggestions.filter((s) => s && s !== word).slice(0, 5);

  useEffect(() => {
    if (!open || !focusOnOpen) return;
    const id = requestAnimationFrame(() => listRef.current?.querySelector<HTMLButtonElement>("button")?.focus());
    return () => cancelAnimationFrame(id);
  }, [open, focusOnOpen]);

  const act = (fn?: () => void) => () => {
    fn?.();
    onOpenChange(false);
    onDone?.();
  };

  // Roving arrows between all buttons, like a menu.
  const onKeyDown = (e: React.KeyboardEvent) => {
    const btns = Array.from(listRef.current?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)") ?? []);
    const i = btns.indexOf(document.activeElement as HTMLButtonElement);
    let next = -1;
    if (e.key === "ArrowDown") next = (i + 1) % btns.length;
    else if (e.key === "ArrowUp") next = (i - 1 + btns.length) % btns.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = btns.length - 1;
    else if (e.key === "Escape") {
      e.preventDefault();
      onOpenChange(false);
      onDone?.();
      return;
    }
    if (next >= 0 && btns[next]) {
      e.preventDefault();
      btns[next]!.focus();
    }
  };

  return (
    <AnchoredPopover rect={rect} open={open} onOpenChange={onOpenChange} side="bottom" align="start" label={`Suggestions for ${word}`} className={cx("lk-spell", className)}>
      <div ref={listRef} onKeyDown={onKeyDown}>
        <p className="lk-spell__head">
          <span className={cx("lk-spell__word", kind === "grammar" && "lk-spell__word--grammar")}>{word}</span>
          {message && <span className="lk-spell__msg">{message}</span>}
        </p>
        {shown.length ? (
          <div className="lk-spell__list" role="group" aria-label="Suggestions">
            {shown.map((s) => (
              <button key={s} type="button" className="lk-spell__sugg lk-focusable" onClick={act(() => onReplace(s))}>
                {s}
              </button>
            ))}
          </div>
        ) : (
          <p className="lk-spell__none">No suggestions</p>
        )}
        {(onIgnore || onAddToDictionary) && <div className="lk-spell__sep" role="separator" />}
        <div className="lk-spell__actions">
          {onIgnore && (
            <button type="button" className="lk-spell__act lk-focusable" onClick={act(onIgnore)}>
              {kind === "grammar" ? "Ignore" : "Ignore Spelling"}
            </button>
          )}
          {onAddToDictionary && kind === "spelling" && (
            <button type="button" className="lk-spell__act lk-focusable" onClick={act(onAddToDictionary)}>
              Learn Spelling
            </button>
          )}
        </div>
      </div>
    </AnchoredPopover>
  );
}
