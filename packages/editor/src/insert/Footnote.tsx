import { useEffect, useState } from "react";
import { Button, Popover, cx } from "@aadi-ui/react";
import "./insert.css";

export interface FootnoteMarkerProps {
  /** Display number (or symbol: *, †). */
  label: string;
  /** The note's text (shown in the popover). */
  text: string;
  /** Scroll to the note at the bottom of the page / end of the document. */
  onGoTo?: () => void;
  /** Save edited text. Omit for read-only. */
  onEdit?: (text: string) => void;
  /** Shows Delete in the popover and is called by it. */
  onDelete?: () => void;
  /** "footnote" or "endnote". Default "footnote". */
  kind?: "footnote" | "endnote";
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Superscript footnote reference. Click (or Enter) shows the note in a popover
 * so readers don't lose their place; editors can change the note in place.
 */
export function FootnoteMarker({ label, text, onGoTo, onEdit, onDelete, kind = "footnote", className }: FootnoteMarkerProps) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(text);
  useEffect(() => {
    if (!open) setEditing(false);
    setDraft(text);
  }, [open, text]);
  const name = kind === "footnote" ? "Footnote" : "Endnote";
  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      side="top"
      label={`${name} ${label}`}
      className={cx("lk-fn", className)}
      content={
        <div className="lk-fn__body">
          <p className="lk-fn__head">{name} {label}</p>
          {editing ? (
            <textarea
              className="lk-composer__input lk-focusable"
              value={draft}
              rows={3}
              autoFocus
              aria-label={`${name} text`}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                  e.preventDefault();
                  onEdit?.(draft.trim());
                  setEditing(false);
                } else if (e.key === "Escape") {
                  e.stopPropagation();
                  e.preventDefault();
                  setEditing(false);
                  setDraft(text);
                }
              }}
            />
          ) : (
            <p className="lk-fn__text">{text || <span className="lk-fn__empty">Empty note</span>}</p>
          )}
          <div className="lk-composer__btns">
            {editing ? (
              <>
                <Button size="sm" variant="plain" magnetic={false} onClick={() => { setEditing(false); setDraft(text); }}>Cancel</Button>
                <Button size="sm" magnetic={false} onClick={() => { onEdit?.(draft.trim()); setEditing(false); }}>Save</Button>
              </>
            ) : (
              <>
                {onDelete && <Button size="sm" variant="plain" tone="red" magnetic={false} onClick={() => { onDelete(); setOpen(false); }}>Delete</Button>}
                <span style={{ flex: 1 }} />
                {onGoTo && <Button size="sm" variant="plain" magnetic={false} onClick={() => { onGoTo(); setOpen(false); }}>Go to Note</Button>}
                {onEdit && <Button size="sm" variant="tinted" magnetic={false} onClick={() => setEditing(true)}>Edit</Button>}
              </>
            )}
          </div>
        </div>
      }
    >
      <button type="button" className="lk-fnref lk-focusable" aria-label={`${name} ${label}`} contentEditable={false}>
        {label}
      </button>
    </Popover>
  );
}
