import { useEffect, useId, useMemo, useState } from "react";
import { Button, Checkbox, Dialog, NumberField, SegmentedControl, cx } from "@aadi-ui/react";
import { PX, fromPx, toPx } from "./units";
import type { Unit } from "./units";
import "./layout.css";

export interface Margins {
  top: number;
  right: number;
  bottom: number;
  left: number;
}
export interface PageSetupValue {
  /** Portrait width/height in px; orientation swaps them for display. */
  width: number;
  height: number;
  orientation: "portrait" | "landscape";
  /** px, relative to the page as displayed (after orientation). */
  margins: Margins;
}

export interface PaperSize {
  id: string;
  label: string;
  width: number;
  height: number;
}

const mm = (n: number) => toPx(n, "mm");
/** Common paper sizes (portrait, px at 96 dpi). */
export const paperSizes: PaperSize[] = [
  { id: "a4", label: "A4", width: mm(210), height: mm(297) },
  { id: "letter", label: "US Letter", width: 8.5 * PX.in, height: 11 * PX.in },
  { id: "legal", label: "US Legal", width: 8.5 * PX.in, height: 14 * PX.in },
  { id: "a5", label: "A5", width: mm(148), height: mm(210) },
  { id: "a3", label: "A3", width: mm(297), height: mm(420) },
  { id: "b5", label: "JIS B5", width: mm(182), height: mm(257) },
  { id: "executive", label: "Executive", width: 7.25 * PX.in, height: 10.5 * PX.in },
  { id: "envelope", label: "#10 Envelope", width: 4.125 * PX.in, height: 9.5 * PX.in },
];

const near = (a: number, b: number) => Math.abs(a - b) < 1;
export function matchPaper(w: number, h: number): PaperSize | undefined {
  return paperSizes.find((p) => (near(p.width, w) && near(p.height, h)) || (near(p.width, h) && near(p.height, w)));
}

export interface PageSetupDialogProps {
  /** Whether it is shown (controlled). */
  open: boolean;
  /** Called with the new open state; `false` when it is dismissed (close button, Escape, backdrop). */
  onOpenChange: (open: boolean) => void;
  /** Current page size, orientation and margins. */
  value: PageSetupValue;
  /** Called with the new page setup. */
  onApply: (v: PageSetupValue) => void;
  /** Unit for the fields. */
  unit: Unit;
  /** Shows the unit switch and is called with the unit picked. */
  onUnitChange?: (u: Unit) => void;
  /** Extra class on the root element. */
  className?: string;
}

/** Paper size, orientation and margins with a live page thumbnail. */
export function PageSetupDialog({ open, onOpenChange, value, onApply, unit, onUnitChange, className }: PageSetupDialogProps) {
  const [draft, setDraft] = useState(value);
  const marginsId = useId();
  useEffect(() => {
    if (open) setDraft(value);
  }, [open, value]);

  const paper = matchPaper(draft.width, draft.height);
  const pw = draft.orientation === "portrait" ? draft.width : draft.height;
  const ph = draft.orientation === "portrait" ? draft.height : draft.width;
  const m = draft.margins;
  const minContent = PX.in; // keep at least 1 inch of text area each way
  const problems = useMemo(() => {
    const out: string[] = [];
    if (pw - m.left - m.right < minContent) out.push("Left and right margins leave too little room for text.");
    if (ph - m.top - m.bottom < minContent) out.push("Top and bottom margins leave too little room for text.");
    return out;
  }, [pw, ph, m, minContent]);

  const r = (px: number) => Number(fromPx(px, unit).toFixed(unit === "in" ? 2 : 1));
  const step = unit === "in" ? 0.25 : unit === "cm" ? 0.5 : unit === "mm" ? 5 : 6;
  const setMargin = (k: keyof Margins) => (v: number) => setDraft((d) => ({ ...d, margins: { ...d.margins, [k]: Math.max(0, toPx(v, unit)) } }));

  const rotateMargins = (mg: Margins, to: "portrait" | "landscape"): Margins =>
    to === "landscape" ? { top: mg.left, right: mg.top, bottom: mg.right, left: mg.bottom } : { top: mg.right, right: mg.bottom, bottom: mg.left, left: mg.top };

  // Thumbnail scale.
  const box = 150;
  const k = box / Math.max(pw, ph);

  return (
    <Dialog className={className}
      open={open}
      onOpenChange={onOpenChange}
      title="Page Setup"
      width={620}
      footer={
        <>
          <Button variant="tinted" tone="gray" magnetic={false} onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button
            magnetic={false}
            disabled={problems.length > 0}
            onClick={() => {
              onApply(draft);
              onOpenChange(false);
            }}
          >
            OK
          </Button>
        </>
      }
    >
      <div className="lk-pagesetup">
        <div className="lk-pagesetup__form">
          <label className="lk-pagesetup__row">
            <span>Paper</span>
            <select
              className="lk-select lk-focusable"
              value={paper?.id ?? "custom"}
              onChange={(e) => {
                const p = paperSizes.find((x) => x.id === e.target.value);
                if (p) setDraft((d) => ({ ...d, width: p.width, height: p.height }));
              }}
            >
              {paperSizes.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label} — {r(p.width)} × {r(p.height)} {unit}
                </option>
              ))}
              <option value="custom">Custom</option>
            </select>
          </label>
          <div className="lk-pagesetup__row">
            <span>Size</span>
            <span className="lk-pagesetup__pair">
              <NumberField aria-label="Width" width={3} value={r(draft.width)} step={step} min={r(PX.in * 2)} max={r(PX.in * 48)} unit={unit} onValueChange={(v) => setDraft((d) => ({ ...d, width: toPx(v, unit) }))} />
              <span aria-hidden="true">×</span>
              <NumberField aria-label="Height" width={3} value={r(draft.height)} step={step} min={r(PX.in * 2)} max={r(PX.in * 48)} unit={unit} onValueChange={(v) => setDraft((d) => ({ ...d, height: toPx(v, unit) }))} />
            </span>
          </div>
          <div className="lk-pagesetup__row">
            <span>Orientation</span>
            <SegmentedControl
              size="sm"
              aria-label="Orientation"
              value={draft.orientation}
              onValueChange={(o) => setDraft((d) => (o === d.orientation ? d : { ...d, orientation: o, margins: rotateMargins(d.margins, o) }))}
              options={[
                { value: "portrait", label: "Portrait" },
                { value: "landscape", label: "Landscape" },
              ]}
            />
          </div>
          <div className="lk-pagesetup__row lk-pagesetup__row--top">
            <span id={marginsId}>Margins</span>
            <div className="lk-pagesetup__margins" role="group" aria-labelledby={marginsId}>
              <NumberField label="Top" width={3} value={r(m.top)} step={step} min={0} unit={unit} onValueChange={setMargin("top")} />
              <NumberField label="Bottom" width={3} value={r(m.bottom)} step={step} min={0} unit={unit} onValueChange={setMargin("bottom")} />
              <NumberField label="Left" width={3} value={r(m.left)} step={step} min={0} unit={unit} onValueChange={setMargin("left")} />
              <NumberField label="Right" width={3} value={r(m.right)} step={step} min={0} unit={unit} onValueChange={setMargin("right")} />
            </div>
          </div>
          {onUnitChange && (
            <div className="lk-pagesetup__row">
              <span>Units</span>
              <SegmentedControl size="sm" aria-label="Units" value={unit} onValueChange={onUnitChange} options={[{ value: "in", label: "in" }, { value: "cm", label: "cm" }, { value: "mm", label: "mm" }, { value: "pt", label: "pt" }]} />
            </div>
          )}
          {problems.map((p) => (
            <p key={p} className="lk-pagesetup__err" role="alert">{p}</p>
          ))}
        </div>
        <div className="lk-pagesetup__thumb" aria-hidden="true">
          <svg width={box} height={box} viewBox={`0 0 ${box} ${box}`}>
            <g transform={`translate(${(box - pw * k) / 2} ${(box - ph * k) / 2})`} className="lk-pagesetup__g">
              <rect className="lk-pagesetup__paper" width={pw * k} height={ph * k} rx="2" />
              <rect
                className="lk-pagesetup__text"
                x={m.left * k}
                y={m.top * k}
                width={Math.max(0, (pw - m.left - m.right) * k)}
                height={Math.max(0, (ph - m.top - m.bottom) * k)}
              />
              {Array.from({ length: Math.max(0, Math.floor(((ph - m.top - m.bottom) * k) / 6)) }, (_, i) => (
                <rect key={i} className="lk-pagesetup__line" x={m.left * k + 2} y={m.top * k + 3 + i * 6} width={Math.max(0, (pw - m.left - m.right) * k - 4 - (i % 5 === 4 ? 16 : 0))} height="2" rx="1" />
              ))}
            </g>
          </svg>
          <span className="lk-pagesetup__cap">{paper ? paper.label : "Custom"} · {r(pw)} × {r(ph)} {unit}</span>
        </div>
      </div>
    </Dialog>
  );
}

export interface ColumnsValue {
  count: number;
  /** px between columns. */
  gap: number;
  line: boolean;
  /** Unequal two-column presets. */
  preset?: "equal" | "left" | "right";
}

export interface ColumnsPickerProps {
  /** Column count, gap and line between. */
  value: ColumnsValue;
  /** Called with the new value. */
  onValueChange: (v: ColumnsValue) => void;
  /** Unit for the gap field. */
  unit: Unit;
  /** Text column width, to cap the count/gap. */
  textWidth: number;
  /** Extra class on the root element. */
  className?: string;
}

const PRESETS: Array<{ id: string; label: string; v: Partial<ColumnsValue>; cols: number[] }> = [
  { id: "1", label: "One", v: { count: 1, preset: "equal" }, cols: [1] },
  { id: "2", label: "Two", v: { count: 2, preset: "equal" }, cols: [1, 1] },
  { id: "3", label: "Three", v: { count: 3, preset: "equal" }, cols: [1, 1, 1] },
  { id: "left", label: "Left", v: { count: 2, preset: "left" }, cols: [1, 2] },
  { id: "right", label: "Right", v: { count: 2, preset: "right" }, cols: [2, 1] },
];

/** Column layout presets plus count, gutter and a divider line. */
export function ColumnsPicker({ value, onValueChange, unit, textWidth, className }: ColumnsPickerProps) {
  const r = (px: number) => Number(fromPx(px, unit).toFixed(unit === "in" ? 2 : 1));
  const minCol = PX.in * 0.75;
  const maxCount = Math.max(1, Math.min(10, Math.floor((textWidth + value.gap) / (minCol + value.gap))));
  const activeId = value.count === 1 ? "1" : value.count === 2 ? (value.preset === "left" ? "left" : value.preset === "right" ? "right" : "2") : value.count === 3 && value.preset !== "left" && value.preset !== "right" ? "3" : null;
  return (
    <div className={cx("lk-columns", className)}>
      <div className="lk-columns__presets" role="radiogroup" aria-label="Columns">
        {PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            role="radio"
            aria-checked={activeId === p.id}
            className="lk-columns__preset lk-focusable"
            disabled={p.v.count! > maxCount}
            onClick={() => onValueChange({ ...value, ...p.v } as ColumnsValue)}
          >
            <span className="lk-columns__ico" aria-hidden="true">
              {p.cols.map((w, i) => (
                <span key={i} style={{ flex: w }} />
              ))}
            </span>
            <span>{p.label}</span>
          </button>
        ))}
      </div>
      <div className="lk-columns__fields">
        <NumberField label="Columns" value={value.count} min={1} max={maxCount} onValueChange={(n) => onValueChange({ ...value, count: Math.round(n), preset: "equal" })} />
        <NumberField
          label="Gutter"
          value={r(value.gap)}
          min={0}
          max={r(PX.in * 2)}
          step={unit === "in" ? 0.05 : 0.1}
          unit={unit}
          disabled={value.count < 2}
          onValueChange={(v) => onValueChange({ ...value, gap: toPx(v, unit) })}
        />
      </div>
      <Checkbox checked={value.line} disabled={value.count < 2} onCheckedChange={(line) => onValueChange({ ...value, line })}>
        Line between columns
      </Checkbox>
    </div>
  );
}
