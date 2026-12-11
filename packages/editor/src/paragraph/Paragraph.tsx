import { type CSSProperties, useState } from "react";
import { DropdownMenu, NumberField, Popover, SegmentedControl, cx } from "@aadi-ui/react";
import { Icons } from "../icons";
import "./paragraph.css";

// ---------------------------------------------------------------- paragraph styles

export interface ParagraphStyleDef {
  id: string;
  name: string;
  /** How the name is previewed in the list (keep sizes modest; it's a menu). */
  preview: CSSProperties;
  shortcut?: string;
}

export const defaultParagraphStyles: ParagraphStyleDef[] = [
  { id: "title", name: "Title", preview: { fontSize: 22, fontWeight: 700, letterSpacing: "-0.02em" } },
  { id: "subtitle", name: "Subtitle", preview: { fontSize: 16, color: "var(--lk-text-secondary)" } },
  { id: "h1", name: "Heading", preview: { fontSize: 18, fontWeight: 700 }, shortcut: "Mod+Alt+1" },
  { id: "h2", name: "Heading 2", preview: { fontSize: 16, fontWeight: 700 }, shortcut: "Mod+Alt+2" },
  { id: "h3", name: "Heading 3", preview: { fontSize: 14, fontWeight: 700 }, shortcut: "Mod+Alt+3" },
  { id: "body", name: "Body", preview: { fontSize: 14 }, shortcut: "Mod+Alt+0" },
  { id: "caption", name: "Caption", preview: { fontSize: 12, color: "var(--lk-text-secondary)" } },
  { id: "quote", name: "Quote", preview: { fontSize: 14, fontStyle: "italic", paddingInlineStart: 8, borderInlineStart: "3px solid var(--lk-fill-hover)" } },
  { id: "code", name: "Code", preview: { fontSize: 13, fontFamily: "ui-monospace, 'SF Mono', Menlo, monospace" } },
];

export interface ParagraphStylePickerProps {
  /** null = selection spans several styles. */
  value: string | null;
  /** Called with the new value. */
  onValueChange: (id: string) => void;
  /** Styles to list (Title, Heading 1, Body…), each drawn in its own style. */
  styles?: ParagraphStyleDef[];
  /** The current paragraph differs from its style (Pages shows "Update"). */
  modified?: boolean;
  /** Adds "Update to match selection" and is called by it. */
  onUpdateStyle?: () => void;
  /** Extra class on the root element. */
  className?: string;
}

/** Paragraph style menu, each style previewed in its own look. */
export function ParagraphStylePicker({ value, onValueChange, styles = defaultParagraphStyles, modified, onUpdateStyle, className }: ParagraphStylePickerProps) {
  const [open, setOpen] = useState(false);
  const current = styles.find((s) => s.id === value);
  return (
    <div className={cx("lk-pstyle", className)}>
      <DropdownMenu
        open={open}
        onOpenChange={setOpen}
        items={[
          { type: "label", label: "Paragraph Styles" },
          {
            type: "radio",
            value: value ?? "",
            onValueChange,
            options: styles.map((s) => ({ value: s.id, label: s.name })),
          },
        ]}
      >
        <button type="button" className="lk-popup lk-pstyle__btn" aria-label={`Paragraph style: ${current?.name ?? "Multiple"}${modified ? ", modified" : ""}`}>
          <span className="lk-popup__value">
            {current ? (
              <span style={{ fontWeight: current.preview.fontWeight }}>{current.name}{modified && <span className="lk-pstyle__mod">*</span>}</span>
            ) : (
              <span className="lk-popup__mixed">Multiple</span>
            )}
          </span>
          <Icons.chevronDown className="lk-popup__chev" />
        </button>
      </DropdownMenu>
      {modified && onUpdateStyle && (
        <button type="button" className="lk-pstyle__update lk-focusable" onClick={onUpdateStyle}>
          Update
        </button>
      )}
    </div>
  );
}

/** Gallery version (for an Inspector): live previews in a scrolling list. */
export type ParagraphStyleListProps = Omit<ParagraphStylePickerProps, "modified" | "onUpdateStyle">;

export function ParagraphStyleList({ value, onValueChange, styles = defaultParagraphStyles }: ParagraphStyleListProps) {
  return (
    <div className="lk-pstyle-list" role="radiogroup" aria-label="Paragraph styles">
      {styles.map((s) => (
        <button
          key={s.id}
          type="button"
          role="radio"
          aria-checked={s.id === value}
          className="lk-pstyle-list__item lk-focusable"
          onClick={() => onValueChange(s.id)}
        >
          <span className="lk-pstyle-list__check" aria-hidden="true">{s.id === value && <Icons.check />}</span>
          <span style={s.preview}>{s.name}</span>
        </button>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------- alignment

export type Alignment = "left" | "center" | "right" | "justify";

export interface AlignmentControlProps {
  /** Current alignment. */
  value: Alignment;
  /** Called with the new value. */
  onValueChange: (a: Alignment) => void;
  /** Extra class on the root element. */
  className?: string;
}

export function AlignmentControl({ value, onValueChange, className }: AlignmentControlProps) {
  return (
    <SegmentedControl className={className}
      aria-label="Alignment"
      iconOnly
      size="sm"
      value={value}
      onValueChange={onValueChange}
      options={[
        { value: "left", label: "Align left", icon: <Icons.alignLeft /> },
        { value: "center", label: "Centre", icon: <Icons.alignCenter /> },
        { value: "right", label: "Align right", icon: <Icons.alignRight /> },
        { value: "justify", label: "Justify", icon: <Icons.alignJustify /> },
      ]}
    />
  );
}

// ---------------------------------------------------------------- lists

export type ListStyle = "none" | "bullet" | "dash" | "number" | "letter" | "roman" | "checklist" | "outline";

const LISTS: Array<{ id: ListStyle; name: string; marks: [string, string, string] }> = [
  { id: "none", name: "None", marks: ["", "", ""] },
  { id: "bullet", name: "Bullet", marks: ["•", "•", "•"] },
  { id: "dash", name: "Dash", marks: ["–", "–", "–"] },
  { id: "number", name: "Numbered", marks: ["1.", "2.", "3."] },
  { id: "letter", name: "Lettered", marks: ["a.", "b.", "c."] },
  { id: "roman", name: "Roman", marks: ["I.", "II.", "III."] },
  { id: "checklist", name: "Checklist", marks: ["☐", "☑", "☐"] },
  { id: "outline", name: "Outline", marks: ["1.", "1.1", "1.2"] },
];

export interface ListStylePickerProps {
  /** Current list style (none, bullet, numbered…). */
  value: ListStyle;
  /** Called with the new value. */
  onValueChange: (v: ListStyle) => void;
  /** Called by Indent. */
  onIndent?: () => void;
  /** Called by Outdent. */
  onOutdent?: () => void;
  /** Indent is available. Default true. */
  canIndent?: boolean;
  /** Outdent is available. Default true. */
  canOutdent?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

/** Bullets & lists: thumbnail grid plus indent/outdent. */
export function ListStylePicker({ value, onValueChange, onIndent, onOutdent, canIndent = true, canOutdent = true, className }: ListStylePickerProps) {
  const [open, setOpen] = useState(false);
  const current = LISTS.find((l) => l.id === value)!;
  return (
    <div className={cx("lk-lists", className)}>
      <Popover
        open={open}
        onOpenChange={setOpen}
        label="Bullets & Lists"
        align="start"
        content={
          <div className="lk-lists__grid" role="radiogroup" aria-label="List style">
            {LISTS.map((l) => (
              <button
                key={l.id}
                type="button"
                role="radio"
                aria-checked={l.id === value}
                aria-label={l.name}
                className="lk-lists__thumb lk-focusable"
                onClick={() => {
                  onValueChange(l.id);
                  setOpen(false);
                }}
              >
                <span className="lk-lists__lines" aria-hidden="true" data-outline={l.id === "outline" || undefined}>
                  {l.marks.map((m, i) => (
                    <span key={i} className="lk-lists__line" data-level={l.id === "outline" && i > 0 ? 1 : 0}>
                      {m && <b>{m}</b>}
                      <i />
                    </span>
                  ))}
                </span>
                <span className="lk-lists__name">{l.name}</span>
              </button>
            ))}
          </div>
        }
      >
        <button type="button" className="lk-popup" aria-label={`List style: ${current.name}`}>
          <span className="lk-popup__value">{current.name}</span>
          <Icons.chevronDown className="lk-popup__chev" />
        </button>
      </Popover>
      <span className="lk-lists__indent" role="group" aria-label="Indent">
        <button type="button" className="lk-iconbtn lk-focusable" aria-label="Decrease indent" disabled={!canOutdent || !onOutdent} onClick={onOutdent}>
          <Icons.outdent />
        </button>
        <button type="button" className="lk-iconbtn lk-focusable" aria-label="Increase indent" disabled={!canIndent || !onIndent} onClick={onIndent}>
          <Icons.indent />
        </button>
      </span>
    </div>
  );
}

// ---------------------------------------------------------------- spacing

export type LineSpacingMode = "lines" | "atLeast" | "exactly";

export interface SpacingValue {
  /** Multiple of the font's line height (lines) or points (atLeast / exactly). */
  line: number;
  mode: LineSpacingMode;
  before: number;
  after: number;
}

export interface SpacingControlProps {
  /** Line spacing and space before/after. */
  value: SpacingValue;
  /** Called with the new value. */
  onValueChange: (v: SpacingValue) => void;
  /** Extra class on the root element. */
  className?: string;
}

export function SpacingControl({ value, onValueChange, className }: SpacingControlProps) {
  const set = (patch: Partial<SpacingValue>) => onValueChange({ ...value, ...patch });
  const isPt = value.mode !== "lines";
  return (
    <div className={cx("lk-spacing", className)}>
      <div className="lk-spacing__line">
        <DropdownMenu
          items={[
            { type: "radio", value: value.mode === "lines" ? String(value.line) : "", onValueChange: (v) => set({ mode: "lines", line: Number(v) }), options: ["1", "1.15", "1.5", "2"].map((v) => ({ value: v, label: v === "1" ? "Single" : v === "2" ? "Double" : v })) },
            { type: "separator" },
            { type: "radio", value: value.mode, onValueChange: (m) => set({ mode: m as LineSpacingMode, line: m === "lines" ? 1 : Math.max(value.line, 12) }), options: [
              { value: "lines", label: "Lines" },
              { value: "atLeast", label: "At Least" },
              { value: "exactly", label: "Exactly" },
            ] },
          ]}
        >
          <button type="button" className="lk-popup" aria-label={`Line spacing mode: ${value.mode === "lines" ? "Lines" : value.mode === "atLeast" ? "At least" : "Exactly"}`}>
            <Icons.spacing className="lk-spacing__icon" />
            <span className="lk-popup__value">{value.mode === "lines" ? "Lines" : value.mode === "atLeast" ? "At Least" : "Exactly"}</span>
            <Icons.chevronDown className="lk-popup__chev" />
          </button>
        </DropdownMenu>
        <NumberField aria-label="Line spacing" value={value.line} onValueChange={(line) => set({ line })} min={isPt ? 1 : 0.5} max={isPt ? 1000 : 10} step={isPt ? 1 : 0.05} unit={isPt ? "pt" : "×"} width={3} />
      </div>
      <div className="lk-spacing__pair">
        <NumberField label="Before" value={value.before} onValueChange={(before) => set({ before })} min={0} max={1000} step={1} unit="pt" width={3} />
        <NumberField label="After" value={value.after} onValueChange={(after) => set({ after })} min={0} max={1000} step={1} unit="pt" width={3} />
      </div>
    </div>
  );
}
