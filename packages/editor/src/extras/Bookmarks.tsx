import { useEffect, useId, useMemo, useState } from "react";
import { Button, Checkbox, Dialog, SegmentedControl, cx } from "@aadi-ui/react";
import "./extras.css";

export interface Bookmark {
  id: string;
  name: string;
  /** Short excerpt of where it points. */
  context?: string;
  page?: number;
}

/** Word's rules: starts with a letter, letters/digits/underscore only, ≤ 40 chars, unique. */
export function checkBookmarkName(name: string, existing: string[]): string | null {
  if (!name) return "Enter a name";
  if (!/^\p{L}/u.test(name)) return "Start with a letter";
  if (!/^[\p{L}\p{M}\p{N}_]+$/u.test(name)) return "Use letters, numbers and _ only (no spaces)";
  if (name.length > 40) return "Use 40 characters or fewer";
  if (existing.some((e) => e.toLowerCase() === name.toLowerCase())) return "A bookmark with this name exists";
  return null;
}

export interface BookmarksDialogProps {
  /** Whether it is shown (controlled). */
  open: boolean;
  /** Called with the new open state; `false` when it is dismissed (close button, Escape, backdrop). */
  onOpenChange: (open: boolean) => void;
  /** Bookmarks in the document. */
  bookmarks: Bookmark[];
  /** Suggested name from the selection. */
  suggestedName?: string;
  /** Called with the new bookmark's name. */
  onAdd: (name: string) => void;
  /** Called with the id of the bookmark to go to. */
  onGoTo: (id: string) => void;
  /** Called with the id of the bookmark deleted. */
  onDelete: (id: string) => void;
  /** Extra class on the root element. */
  className?: string;
}

/** Add a bookmark at the selection, or jump to / delete existing ones. */
export function BookmarksDialog({ open, onOpenChange, bookmarks, suggestedName = "", onAdd, onGoTo, onDelete, className }: BookmarksDialogProps) {
  const [name, setName] = useState("");
  const [sel, setSel] = useState<string | null>(null);
  const [sort, setSort] = useState<"name" | "location">("location");
  const errId = useId();
  useEffect(() => {
    if (open) {
      setName(suggestedName.replace(/[^\p{L}\p{M}\p{N}_]+/gu, "_").replace(/^[^\p{L}]+/u, "").slice(0, 40));
      setSel(null);
    }
  }, [open, suggestedName]);
  const err = name ? checkBookmarkName(name, bookmarks.map((b) => b.name)) : null;
  const list = useMemo(() => (sort === "name" ? [...bookmarks].sort((a, b) => a.name.localeCompare(b.name)) : bookmarks), [bookmarks, sort]);
  const chosen = bookmarks.find((b) => b.id === sel);
  return (
    <Dialog className={className}
      open={open}
      onOpenChange={onOpenChange}
      title="Bookmarks"
      width={460}
      footer={
        <>
          <Button variant="plain" tone="red" magnetic={false} disabled={!chosen} onClick={() => chosen && (onDelete(chosen.id), setSel(null))}>Delete</Button>
          <span style={{ flex: 1 }} />
          <Button variant="tinted" tone="gray" magnetic={false} disabled={!chosen} onClick={() => { if (chosen) { onGoTo(chosen.id); onOpenChange(false); } }}>Go To</Button>
          <Button magnetic={false} disabled={!name || !!err} onClick={() => { onAdd(name); setName(""); }}>Add</Button>
        </>
      }
    >
      <div className="lk-bm">
        <label className="lk-pagesetup__row">
          <span>Name</span>
          <span className="lk-export__name" data-invalid={!!err || undefined}>
            <input className="lk-find__input" value={name} maxLength={60} placeholder="e.g. Appendix_A" aria-invalid={!!err || undefined} aria-describedby={err ? errId : undefined} data-autofocus
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && name && !err) { e.preventDefault(); onAdd(name); setName(""); } }}
            />
          </span>
        </label>
        {err && <p id={errId} className="lk-pagesetup__err" role="alert">{err}</p>}
        <div className="lk-bm__head">
          <span className="lk-share__h">{bookmarks.length} {bookmarks.length === 1 ? "bookmark" : "bookmarks"}</span>
          <SegmentedControl size="sm" aria-label="Sort" value={sort} onValueChange={setSort} options={[{ value: "location", label: "Location" }, { value: "name", label: "Name" }]} />
        </div>
        {bookmarks.length ? (
          <ul className="lk-bm__list" role="listbox" aria-label="Bookmarks" tabIndex={0} aria-activedescendant={sel ? `${errId}-${sel}` : undefined}
            onKeyDown={(e) => {
              const i = list.findIndex((b) => b.id === sel);
              const d = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
              if (d) { e.preventDefault(); setSel(list[Math.max(0, Math.min(list.length - 1, i + d))]?.id ?? null); }
              else if (e.key === "Enter" && chosen) { e.preventDefault(); onGoTo(chosen.id); onOpenChange(false); }
              else if ((e.key === "Delete" || e.key === "Backspace") && chosen) { e.preventDefault(); onDelete(chosen.id); setSel(null); }
            }}
          >
            {list.map((b) => (
              <li key={b.id} id={`${errId}-${b.id}`} role="option" aria-selected={b.id === sel} className="lk-version" onClick={() => setSel(b.id)} onDoubleClick={() => { onGoTo(b.id); onOpenChange(false); }}>
                <span className="lk-version__name">{b.name}</span>
                <span className="lk-version__meta">{b.page !== undefined && `Page ${b.page}`}{b.context && ` · ${b.context}`}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="lk-versions__empty">No bookmarks yet. Select some text, name it, and press Add.</p>
        )}
      </div>
    </Dialog>
  );
}

export type RefTargetKind = "heading" | "bookmark" | "footnote" | "figure" | "table";
export interface RefTarget {
  id: string;
  kind: RefTargetKind;
  label: string;
  number?: string;
  page?: number;
}
export type RefFormat = "text" | "number" | "page" | "aboveBelow";

export interface CrossReferenceDialogProps {
  /** Whether it is shown (controlled). */
  open: boolean;
  /** Called with the new open state; `false` when it is dismissed (close button, Escape, backdrop). */
  onOpenChange: (open: boolean) => void;
  /** Headings, figures, tables and bookmarks to refer to. */
  targets: RefTarget[];
  /** Called with the target, format and whether to link it. */
  onInsert: (v: { targetId: string; format: RefFormat; hyperlink: boolean }) => void;
  /** Extra class on the root element. */
  className?: string;
}

const KIND_LABEL: Record<RefTargetKind, string> = { heading: "Headings", bookmark: "Bookmarks", footnote: "Footnotes", figure: "Figures", table: "Tables" };

/** Insert a reference that stays up to date: “see page 4”, “Table 2”, “above”. */
export function CrossReferenceDialog({ open, onOpenChange, targets, onInsert, className }: CrossReferenceDialogProps) {
  const kinds = (Object.keys(KIND_LABEL) as RefTargetKind[]).filter((k) => targets.some((t) => t.kind === k));
  const [kind, setKind] = useState<RefTargetKind>(kinds[0] ?? "heading");
  const [sel, setSel] = useState<string | null>(null);
  const [format, setFormat] = useState<RefFormat>("text");
  const [link, setLink] = useState(true);
  const lid = useId();
  useEffect(() => {
    if (open) setSel(null);
  }, [open, kind]);
  const list = targets.filter((t) => t.kind === kind);
  const t = list.find((x) => x.id === sel);
  const preview = !t ? "" : format === "page" ? `page ${t.page ?? "?"}` : format === "number" ? (t.number ?? "—") : format === "aboveBelow" ? "above" : t.label;
  return (
    <Dialog className={className}
      open={open}
      onOpenChange={onOpenChange}
      title="Cross-Reference"
      width={480}
      footer={
        <>
          <Button variant="tinted" tone="gray" magnetic={false} onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button magnetic={false} disabled={!t} onClick={() => { if (t) { onInsert({ targetId: t.id, format, hyperlink: link }); onOpenChange(false); } }}>Insert</Button>
        </>
      }
    >
      <div className="lk-bm">
        {kinds.length > 1 && (
          <SegmentedControl size="sm" block aria-label="Refer to" value={kind} onValueChange={setKind} options={kinds.map((k) => ({ value: k, label: KIND_LABEL[k] }))} />
        )}
        {list.length ? (
          <ul className={cx("lk-bm__list")} role="listbox" aria-label={KIND_LABEL[kind]} tabIndex={0} aria-activedescendant={sel ? `${lid}-${sel}` : undefined}
            onKeyDown={(e) => {
              const i = list.findIndex((x) => x.id === sel);
              const d = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
              if (d) { e.preventDefault(); setSel(list[Math.max(0, Math.min(list.length - 1, i + d))]?.id ?? null); }
            }}
          >
            {list.map((x) => (
              <li key={x.id} id={`${lid}-${x.id}`} role="option" aria-selected={x.id === sel} className="lk-version" onClick={() => setSel(x.id)}>
                <span className="lk-version__name">{x.number ? `${x.number}  ` : ""}{x.label}</span>
                {x.page !== undefined && <span className="lk-version__meta">Page {x.page}</span>}
              </li>
            ))}
          </ul>
        ) : (
          <p className="lk-versions__empty">Nothing to refer to yet.</p>
        )}
        <div className="lk-pagesetup__row">
          <span>Insert as</span>
          <SegmentedControl size="sm" aria-label="Insert as" value={format} onValueChange={setFormat}
            options={[{ value: "text", label: "Text" }, { value: "number", label: "Number", disabled: kind === "heading" || kind === "bookmark" }, { value: "page", label: "Page" }, { value: "aboveBelow", label: "Above/Below" }]} />
        </div>
        <Checkbox checked={link} onCheckedChange={setLink}>Link to the target</Checkbox>
        <p className="lk-bm__preview" aria-live="polite">{t ? <>Preview: “see <b>{preview}</b>”</> : "Choose what to refer to."}</p>
      </div>
    </Dialog>
  );
}
