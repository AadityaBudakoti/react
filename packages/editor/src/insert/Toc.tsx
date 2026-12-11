import { AnimatePresence, motion } from "motion/react";
import { Button, cx, useReducedMotion } from "@aadi-ui/react";
import "./insert.css";

export interface TocEntry {
  id: string;
  /** 1 = Heading 1. */
  level: number;
  text: string;
  page?: number;
}

export interface TocBlockProps {
  /** Headings: id, text, level, page. */
  entries: TocEntry[];
  /** Called with the heading id when an entry is clicked. */
  onJump: (id: string) => void;
  /** Shows Update and is called by it. */
  onUpdate: () => void;
  /** Headings changed since the last update. */
  stale?: boolean;
  /** Shows progress on Update. */
  updating?: boolean;
  /** Deepest level shown. Default 3. */
  depth?: number;
  /** Show page numbers. Default true. */
  showPageNumbers?: boolean;
  /** Heading. Default "Contents". */
  title?: string;
  /** Shows the block's selection outline. */
  selected?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Table-of-contents block for the page. Entries are links; dot leaders run to the
 * page number. Shows an "Update" pill when the headings have changed.
 */
export function TocBlock({ entries, onJump, onUpdate, stale, updating, depth = 3, showPageNumbers = true, title = "Contents", selected, className }: TocBlockProps) {
  const reduced = useReducedMotion();
  const shown = entries.filter((e) => e.level >= 1 && e.level <= depth);
  const minLevel = Math.min(...shown.map((e) => e.level), 1);
  return (
    <nav className={cx("lk-toc", className)} aria-label={title} data-selected={selected || undefined} contentEditable={false}>
      <div className="lk-toc__head">
        <p className="lk-toc__title">{title}</p>
        <AnimatePresence initial={false}>
          {(stale || selected) && (
            <motion.span
              initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ type: "spring", stiffness: 500, damping: 34 }}
              className="lk-toc__update"
            >
              {stale && <span className="lk-toc__stale">Headings changed</span>}
              <Button size="sm" variant={stale ? "tinted" : "plain"} magnetic={false} loading={updating} loadingLabel="Updating" onClick={onUpdate}>
                Update
              </Button>
            </motion.span>
          )}
        </AnimatePresence>
      </div>
      {shown.length === 0 ? (
        <p className="lk-toc__empty">Use Heading styles in your document to build the contents.</p>
      ) : (
        <ol className="lk-toc__list">
          {shown.map((e) => (
            <li key={e.id} className="lk-toc__item" style={{ paddingInlineStart: `${(e.level - minLevel) * 18}px` }} data-level={e.level}>
              <a
                href={`#${e.id}`}
                className="lk-toc__link lk-focusable"
                onClick={(ev) => {
                  ev.preventDefault();
                  onJump(e.id);
                }}
              >
                <span className="lk-toc__text">{e.text || "Untitled"}</span>
                {showPageNumbers && e.page !== undefined && (
                  <>
                    <span className="lk-toc__dots" aria-hidden="true" />
                    <span className="lk-toc__page">
                      <span className="lk-sr-only">, page </span>
                      {e.page}
                    </span>
                  </>
                )}
              </a>
            </li>
          ))}
        </ol>
      )}
    </nav>
  );
}
