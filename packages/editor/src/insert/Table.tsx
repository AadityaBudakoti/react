import { useCallback, useEffect, useId, useRef, useState } from "react";
import { DropdownMenu, Toolbar, ToolbarButton, ToolbarGroup, ToolbarSeparator, cx } from "@aadi-ui/react";
import type { MenuEntry } from "@aadi-ui/react";
import { ColorWell } from "../color/ColorPicker";
import "./insert.css";

export interface TableSize {
  rows: number;
  cols: number;
}

export interface TableGridPickerProps {
  /** Called with the rows × columns chosen. */
  onPick: (size: TableSize) => void;
  /** Largest grid offered. Default 10 × 10. */
  maxRows?: number;
  /** Widest table offered. Default 10. */
  maxCols?: number;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Hover (or arrow-key) over the grid to choose a table size; click or Enter inserts.
 * The grid starts at 5 × 5 and grows as you approach its edge, up to the max.
 */
export function TableGridPicker({ onPick, maxRows = 10, maxCols = 10, className }: TableGridPickerProps) {
  const [sel, setSel] = useState<TableSize>({ rows: 1, cols: 1 });
  const [touched, setTouched] = useState(false);
  const rows = Math.min(maxRows, Math.max(5, sel.rows + 1));
  const cols = Math.min(maxCols, Math.max(5, sel.cols + 1));
  const gridRef = useRef<HTMLDivElement>(null);
  const labelId = useId();
  const hintId = useId();

  useEffect(() => {
    gridRef.current?.focus({ preventScroll: true });
  }, []);

  const onKeyDown = (e: React.KeyboardEvent) => {
    let { rows: r, cols: c } = sel;
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    if (e.key === "ArrowRight") c += rtl ? -1 : 1;
    else if (e.key === "ArrowLeft") c += rtl ? 1 : -1;
    else if (e.key === "ArrowDown") r++;
    else if (e.key === "ArrowUp") r--;
    else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onPick(sel);
      return;
    } else return;
    e.preventDefault();
    setTouched(true);
    setSel({ rows: clamp(r, 1, maxRows), cols: clamp(c, 1, maxCols) });
  };

  return (
    <div className={cx("lk-tgrid", className)}>
      <div
        ref={gridRef}
        className="lk-tgrid__grid lk-focusable"
        role="application"
        tabIndex={0}
        aria-label="Table size"
        aria-roledescription="size picker"
        aria-describedby={`${labelId} ${hintId}`}
        style={{ gridTemplateColumns: `repeat(${cols}, 18px)` }}
        onKeyDown={onKeyDown}
        onPointerLeave={() => !touched && setSel({ rows: 1, cols: 1 })}
      >
        {Array.from({ length: rows * cols }, (_, i) => {
          const r = Math.floor(i / cols) + 1;
          const c = (i % cols) + 1;
          const on = r <= sel.rows && c <= sel.cols;
          return (
            <span
              key={i}
              className="lk-tgrid__cell"
              data-on={on || undefined}
              aria-hidden="true"
              onPointerEnter={() => setSel({ rows: r, cols: c })}
              onClick={() => onPick({ rows: r, cols: c })}
            />
          );
        })}
      </div>
      <p id={labelId} className="lk-tgrid__label" aria-live="polite">
        {sel.rows} × {sel.cols} {sel.rows === 1 && sel.cols === 1 ? "cell" : "table"}
      </p>
      <span id={hintId} className="lk-sr-only">Use arrow keys to choose the size, then press Enter.</span>
    </div>
  );
}

function clamp(n: number, lo: number, hi: number) {
  return Math.min(hi, Math.max(lo, n));
}

export type TableCommand =
  | "rowAbove" | "rowBelow" | "colBefore" | "colAfter"
  | "deleteRow" | "deleteCol" | "deleteTable"
  | "merge" | "split" | "headerRow" | "headerCol" | "distributeCols";

export type BorderPreset = "all" | "outer" | "inner" | "horizontal" | "none";

export interface TableToolbarProps {
  /** Called with the table command (insert row above, merge…). */
  onCommand: (cmd: TableCommand) => void;
  /** Merge needs a multi-cell selection; split needs a merged cell. */
  canMerge?: boolean;
  /** Split cells is available. */
  canSplit?: boolean;
  /** The first row is a header row. */
  headerRow?: boolean;
  /** The first column is a header column. */
  headerCol?: boolean;
  /** Current border preset. */
  border: BorderPreset;
  /** Called with the new border preset. */
  onBorderChange: (b: BorderPreset) => void;
  /** Cell shading colour, or null. */
  shading: string | null;
  /** Called with the new shading colour, or null. */
  onShadingChange: (c: string | null) => void;
  /** Extra class on the root element. */
  className?: string;
}

const TIcon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);
const ICONS = {
  rowAbove: "M3.5 10.5h13v6h-13zM10 3v5M7.5 5.5h5",
  rowBelow: "M3.5 3.5h13v6h-13zM10 12v5M7.5 14.5h5",
  colBefore: "M10.5 3.5h6v13h-6zM3 10h5M5.5 7.5v5",
  colAfter: "M3.5 3.5h6v13h-6zM12 10h5M14.5 7.5v5",
  merge: "M3.5 4.5h13v11h-13zM6.5 10h7M8.5 8l-2 2 2 2M11.5 8l2 2-2 2",
  split: "M3.5 4.5h13v11h-13zM10 4.5v11M7.5 8l-2 2 2 2M12.5 8l2 2-2 2",
  delete: "M3.5 4.5h13v11h-13zM7.5 8l5 4M12.5 8l-5 4",
};
const BORDERS: Record<BorderPreset, { label: string; d: string }> = {
  all: { label: "All borders", d: "M3.5 3.5h13v13h-13zM10 3.5v13M3.5 10h13" },
  outer: { label: "Outside borders", d: "M3.5 3.5h13v13h-13z" },
  inner: { label: "Inside borders", d: "M10 3.5v13M3.5 10h13" },
  horizontal: { label: "Horizontal borders", d: "M3.5 3.5h13M3.5 10h13M3.5 16.5h13" },
  none: { label: "No borders", d: "M3.5 3.5h13v13h-13z" },
};

/** Contextual table toolbar, shown while the caret is in a table. */
export function TableToolbar({
  onCommand,
  canMerge,
  canSplit,
  headerRow,
  headerCol,
  border,
  onBorderChange,
  shading,
  onShadingChange,
  className,
}: TableToolbarProps) {
  const del: MenuEntry[] = [
    { label: "Delete Row", onSelect: () => onCommand("deleteRow") },
    { label: "Delete Column", onSelect: () => onCommand("deleteCol") },
    { type: "separator" },
    { label: "Delete Table", destructive: true, onSelect: () => onCommand("deleteTable") },
  ];
  const borderMenu: MenuEntry[] = [
    { type: "radio", value: border, onValueChange: (v) => onBorderChange(v as BorderPreset), options: (Object.keys(BORDERS) as BorderPreset[]).map((k) => ({ value: k, label: BORDERS[k].label })) },
  ];
  const more: MenuEntry[] = [
    { type: "checkbox", label: "Header Row", checked: !!headerRow, onCheckedChange: () => onCommand("headerRow") },
    { type: "checkbox", label: "Header Column", checked: !!headerCol, onCheckedChange: () => onCommand("headerCol") },
    { type: "separator" },
    { label: "Distribute Columns Evenly", onSelect: () => onCommand("distributeCols") },
  ];
  return (
    <Toolbar aria-label="Table" variant="compact" className={cx("lk-ttoolbar", className)}>
      <ToolbarGroup>
        <ToolbarButton label="Insert row above" icon={<TIcon d={ICONS.rowAbove} />} onClick={() => onCommand("rowAbove")} />
        <ToolbarButton label="Insert row below" icon={<TIcon d={ICONS.rowBelow} />} onClick={() => onCommand("rowBelow")} />
        <ToolbarButton label="Insert column before" icon={<TIcon d={ICONS.colBefore} />} onClick={() => onCommand("colBefore")} />
        <ToolbarButton label="Insert column after" icon={<TIcon d={ICONS.colAfter} />} onClick={() => onCommand("colAfter")} />
      </ToolbarGroup>
      <ToolbarSeparator />
      <ToolbarGroup>
        <ToolbarButton label="Merge cells" icon={<TIcon d={ICONS.merge} />} disabled={!canMerge} onClick={() => onCommand("merge")} />
        <ToolbarButton label="Split cell" icon={<TIcon d={ICONS.split} />} disabled={!canSplit} onClick={() => onCommand("split")} />
      </ToolbarGroup>
      <ToolbarSeparator />
      <ToolbarGroup>
        <DropdownMenu items={borderMenu}>
          <ToolbarButton label={`Borders: ${BORDERS[border].label}`} icon={<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray={border === "none" ? "2 2" : undefined} aria-hidden="true"><path d={BORDERS[border].d} /></svg>} />
        </DropdownMenu>
        <ColorWell value={shading} onValueChange={onShadingChange} allowNone label="Cell shading" className="lk-ttoolbar__well" />
      </ToolbarGroup>
      <ToolbarSeparator />
      <ToolbarGroup>
        <DropdownMenu items={del}>
          <ToolbarButton label="Delete" icon={<TIcon d={ICONS.delete} />} />
        </DropdownMenu>
        <DropdownMenu items={more} align="end">
          <ToolbarButton label="Table options" icon={<svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><circle cx="5" cy="10" r="1.5" /><circle cx="10" cy="10" r="1.5" /><circle cx="15" cy="10" r="1.5" /></svg>} />
        </DropdownMenu>
      </ToolbarGroup>
    </Toolbar>
  );
}

export interface ColumnResizerProps {
  /** Column widths in px. */
  widths: number[];
  /** Called with the new widths while a divider is dragged or moved with the keyboard. */
  onWidthsChange?: (widths: number[]) => void;
  /**
   * Old name for `onWidthsChange`; still works.
   * @deprecated Use `onWidthsChange`.
   */
  onChange?: (widths: number[]) => void;
  /** Called once when a drag (or a keyboard nudge run) finishes — commit to history here. */
  onCommit?: (widths: number[]) => void;
  /** Narrowest column in px. Default 32. */
  minWidth?: number;
  /** Height of the table (handles span it). */
  height: number;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Drag handles between table columns. Dragging moves width between the two
 * neighbours (the table keeps its width). Arrow keys nudge 4px, Shift = 20px.
 * Double-click a handle to make its two columns equal.
 */
export function ColumnResizer({ widths, onWidthsChange, onChange: onChangeDeprecated, onCommit, minWidth = 32, height, className }: ColumnResizerProps) {
  const onChange = onWidthsChange ?? onChangeDeprecated ?? (() => {});
  const latest = useRef(widths);
  latest.current = widths;
  const [dragging, setDragging] = useState<number | null>(null);

  const move = useCallback(
    (i: number, dx: number, base: number[]) => {
      const a = base[i]!;
      const b = base[i + 1]!;
      const d = Math.max(minWidth - a, Math.min(b - minWidth, dx));
      const next = base.slice();
      next[i] = a + d;
      next[i + 1] = b - d;
      onChange(next);
      return next;
    },
    [minWidth, onChange],
  );

  let x = 0;
  return (
    <div className={cx("lk-colresize", className)} style={{ height }}>
      {widths.slice(0, -1).map((w, i) => {
        x += w;
        return (
          <div
            key={i}
            className="lk-colresize__handle"
            data-dragging={dragging === i || undefined}
            style={{ insetInlineStart: x - 4, height }}
            role="separator"
            aria-orientation="vertical"
            aria-label={`Resize columns ${i + 1} and ${i + 2}`}
            aria-valuenow={Math.round(widths[i]!)}
            aria-valuemin={minWidth}
            aria-valuemax={Math.round(widths[i]! + widths[i + 1]! - minWidth)}
            tabIndex={0}
            onPointerDown={(e) => {
              if (e.button !== 0) return;
              e.preventDefault();
              const el = e.currentTarget;
              el.setPointerCapture(e.pointerId);
              const startX = e.clientX;
              const base = latest.current.slice();
              const rtl = getComputedStyle(el).direction === "rtl";
              let last = base;
              setDragging(i);
              const onMove = (ev: PointerEvent) => {
                last = move(i, (ev.clientX - startX) * (rtl ? -1 : 1), base);
              };
              const onUp = () => {
                el.removeEventListener("pointermove", onMove);
                el.removeEventListener("pointerup", onUp);
                el.removeEventListener("pointercancel", onUp);
                setDragging(null);
                onCommit?.(last);
              };
              el.addEventListener("pointermove", onMove);
              el.addEventListener("pointerup", onUp);
              el.addEventListener("pointercancel", onUp);
            }}
            onDoubleClick={() => {
              const base = latest.current.slice();
              const avg = (base[i]! + base[i + 1]!) / 2;
              const next = move(i, avg - base[i]!, base);
              onCommit?.(next);
            }}
            onKeyDown={(e) => {
              const step = e.shiftKey ? 20 : 4;
              const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
              let dx = 0;
              if (e.key === "ArrowRight") dx = rtl ? -step : step;
              else if (e.key === "ArrowLeft") dx = rtl ? step : -step;
              else return;
              e.preventDefault();
              move(i, dx, latest.current.slice());
            }}
            onKeyUp={(e) => {
              if (e.key === "ArrowRight" || e.key === "ArrowLeft") onCommit?.(latest.current);
            }}
          />
        );
      })}
    </div>
  );
}
