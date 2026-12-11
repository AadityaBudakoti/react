import { useCallback, useEffect, useId, useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Button, Tooltip, useReducedMotion, cx } from "@aadi-ui/react";
import { Icons } from "../icons";
import type { FindOptions } from "./find";
import "./review.css";

export interface FindReplaceBarProps {
  /** Whether it is shown (controlled). */
  open: boolean;
  /** Called with `false` when the user dismisses it (close button, Escape, backdrop). */
  onOpenChange?: (open: boolean) => void;
  /**
   * Old name for `onOpenChange`; still works.
   * @deprecated Use `onOpenChange`.
   */
  onClose?: () => void;
  /** Search text (controlled). */
  query: string;
  /** Called with the new search text. */
  onQueryChange: (q: string) => void;
  /** Replacement text (controlled). */
  replacement?: string;
  /** Called with the new replacement text. */
  onReplacementChange?: (r: string) => void;
  /** Match case, whole words, regular expression. */
  options: FindOptions;
  /** Called with the new options. */
  onOptionsChange: (o: FindOptions) => void;
  /** Total matches; null while searching a large document. */
  count: number | null;
  /** 0-based index of the current match, or -1 for none. */
  current: number;
  /** Go to the next match (Enter). */
  onNext: () => void;
  /** Go to the previous match (Shift+Enter). */
  onPrevious: () => void;
  /** Replace the current match. */
  onReplace?: () => void;
  /** Replace every match. */
  onReplaceAll?: () => void;
  /** Show the replace row (Find and Replace mode). */
  showReplace?: boolean;
  /** Shows the replace toggle and is called with its new state. */
  onShowReplaceChange?: (v: boolean) => void;
  /** Pattern error from findMatches(), shown under the field. */
  error?: string | null;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Find & Replace bar (slides down over the document). Enter = next, Shift+Enter =
 * previous, Esc = close. Result counts are announced politely, not on every keystroke.
 */
export function FindReplaceBar({
  open,
  onOpenChange,
  onClose: onCloseDeprecated,
  query,
  onQueryChange,
  replacement = "",
  onReplacementChange,
  options,
  onOptionsChange,
  count,
  current,
  onNext,
  onPrevious,
  onReplace,
  onReplaceAll,
  showReplace = false,
  onShowReplaceChange,
  error,
  className,
}: FindReplaceBarProps) {
  const onClose = useCallback(() => (onOpenChange ? onOpenChange(false) : onCloseDeprecated?.()), [onOpenChange, onCloseDeprecated]);
  const reduced = useReducedMotion();
  const findRef = useRef<HTMLInputElement>(null);
  const errId = useId();
  const statusId = useId();

  useEffect(() => {
    if (open) {
      findRef.current?.focus();
      findRef.current?.select();
    }
  }, [open]);

  const has = !error && (count ?? 0) > 0;
  const status = error ? "" : !query ? "" : count === null ? "Searching…" : count === 0 ? "No matches" : `${current + 1} of ${count}`;
  const toggle = (k: keyof FindOptions, label: string, glyph: string) => (
    <Tooltip label={label}>
      <button
        type="button"
        className="lk-find__opt lk-focusable"
        aria-pressed={!!options[k]}
        aria-label={label}
        onClick={() => onOptionsChange({ ...options, [k]: !options[k] })}
      >
        <span aria-hidden="true">{glyph}</span>
      </button>
    </Tooltip>
  );

  const onKey = (e: React.KeyboardEvent) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className={cx("lk-find lk-glass", className)}
          role="search"
          aria-label="Find and replace"
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, y: -8, transition: { duration: 0.12 } }}
          transition={{ type: "spring", stiffness: 500, damping: 38 }}
          onKeyDown={onKey}
        >
          <div className="lk-find__row">
            {onShowReplaceChange && (
              <button
                type="button"
                className="lk-find__disclose lk-focusable"
                aria-expanded={showReplace}
                aria-label="Show replace"
                onClick={() => onShowReplaceChange(!showReplace)}
              >
                <svg viewBox="0 0 10 10" data-open={showReplace || undefined} aria-hidden="true"><path d="M3 2l4 3-4 3z" fill="currentColor" /></svg>
              </button>
            )}
            <div className="lk-find__field" data-invalid={!!error || undefined}>
              <Icons.search className="lk-find__icon" />
              <input
                ref={findRef}
                className="lk-find__input"
                value={query}
                placeholder="Find"
                aria-label="Find"
                aria-invalid={!!error || undefined}
                aria-describedby={`${statusId}${error ? ` ${errId}` : ""}`}
                spellCheck={false}
                autoComplete="off"
                onChange={(e) => onQueryChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.nativeEvent.isComposing || e.key !== "Enter") return;
                  e.preventDefault();
                  if (!has) return;
                  if (e.shiftKey) onPrevious();
                  else onNext();
                }}
              />
              <span id={statusId} className="lk-find__count" aria-live="polite">{status}</span>
              <span className="lk-find__opts">
                {toggle("caseSensitive", "Match case", "Aa")}
                {toggle("wholeWord", "Whole words", "W")}
                {toggle("regex", "Regular expression", ".*")}
              </span>
            </div>
            <span className="lk-find__nav" role="group" aria-label="Navigate matches">
              <Tooltip label="Previous" shortcut="Shift+Enter">
                <button type="button" className="lk-iconbtn lk-focusable" aria-label="Previous match" disabled={!has} onClick={onPrevious}>
                  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="m5.5 12 4.5-4.5 4.5 4.5" /></svg>
                </button>
              </Tooltip>
              <Tooltip label="Next" shortcut="Enter">
                <button type="button" className="lk-iconbtn lk-focusable" aria-label="Next match" disabled={!has} onClick={onNext}>
                  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="m5.5 8 4.5 4.5L14.5 8" /></svg>
                </button>
              </Tooltip>
            </span>
            <Button size="sm" variant="plain" magnetic={false} onClick={onClose}>Done</Button>
          </div>
          {error && (
            <p id={errId} className="lk-find__error" role="alert">
              {error}
            </p>
          )}
          {showReplace && onReplacementChange && (
            <div className="lk-find__row lk-find__row--replace">
              <div className="lk-find__field">
                <input
                  className="lk-find__input"
                  value={replacement}
                  placeholder="Replace"
                  aria-label="Replace with"
                  spellCheck={false}
                  autoComplete="off"
                  onChange={(e) => onReplacementChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.nativeEvent.isComposing && has) {
                      e.preventDefault();
                      onReplace?.();
                    }
                  }}
                />
              </div>
              <Button size="sm" variant="tinted" tone="gray" magnetic={false} disabled={!has || current < 0} onClick={onReplace}>Replace</Button>
              <Button size="sm" variant="tinted" magnetic={false} disabled={!has} onClick={onReplaceAll}>Replace All</Button>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
