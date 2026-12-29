import { Children, Fragment, isValidElement, useCallback, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactElement, type ReactNode } from "react";
import { inertAttr } from "../hooks";
import { cx } from "../utils";
import { dirOf } from "../shell/internal";
import "./layout.css";

export interface ResizablePanelProps {
  children: ReactNode;
  /** Accessible name; the divider before the next panel is announced as "Resize {label}". */
  label: string;
  /** Starting size in % of the group. Panels without one share what is left. */
  defaultSize?: number;
  /** Smallest size in %. Default 10. */
  minSize?: number;
  /** Largest size in %. Default 100. */
  maxSize?: number;
  /** Snaps shut when dragged below half its minimum; Enter on its divider folds and unfolds it. */
  collapsible?: boolean;
  className?: string;
}

/** One pane of `ResizablePanels`. */
export function ResizablePanel({ children }: ResizablePanelProps) {
  return <>{children}</>;
}

export interface ResizablePanelsProps {
  /** `ResizablePanel` elements. */
  children: ReactNode;
  /** Side by side (default) or stacked. */
  direction?: "horizontal" | "vertical";
  /** Sizes in % in order (controlled). */
  sizes?: number[];
  /** Called with every size while resizing: store it to restore the layout. */
  onSizesChange?: (sizes: number[]) => void;
  className?: string;
  style?: CSSProperties;
}

const r2 = (n: number) => Math.round(n * 100) / 100;

function initial(ps: ResizablePanelProps[]): number[] {
  const known = ps.reduce((s, p) => s + (p.defaultSize ?? 0), 0);
  const free = ps.filter((p) => p.defaultSize == null).length;
  const raw = ps.map((p) => p.defaultSize ?? Math.max(0, 100 - known) / Math.max(1, free));
  const total = raw.reduce((a, b) => a + b, 0) || 1;
  return raw.map((v) => (v * 100) / total);
}

/** Panes with dividers you can drag, or move with the keyboard. Sizes are percentages, so the layout fits any width. */
export function ResizablePanels({ children, direction = "horizontal", sizes: controlled, onSizesChange, className, style }: ResizablePanelsProps) {
  const panels = useMemo(() => Children.toArray(children).filter(isValidElement).map((c) => (c as ReactElement<ResizablePanelProps>).props), [children]);
  const [inner, setInner] = useState(() => initial(panels));
  const sizes = controlled?.length === panels.length ? controlled : inner.length === panels.length ? inner : initial(panels);
  const root = useRef<HTMLDivElement>(null);
  const drag = useRef<{ i: number; at: number; px: number; from: number[]; sign: number } | null>(null);
  const restore = useRef<Record<number, number>>({});
  const [active, setActive] = useState<number | null>(null);
  const horizontal = direction === "horizontal";
  const start = useRef(sizes);

  const commit = useCallback((next: number[]) => {
    if (next.every((v, i) => Math.abs(v - sizes[i]!) < 0.01)) return;
    setInner(next);
    onSizesChange?.(next.map(r2));
  }, [sizes, onSizesChange]);

  const lim = (i: number) => ({ min: panels[i]!.minSize ?? 10, max: panels[i]!.maxSize ?? 100, fold: !!panels[i]!.collapsible });
  /** Moves divider i by delta %, starting from `from`, respecting both neighbours' limits. */
  const shift = (from: number[], i: number, delta: number) => {
    const sum = from[i]! + from[i + 1]!;
    const a = lim(i);
    const b = lim(i + 1);
    let v = from[i]! + delta;
    if (a.fold && v < a.min / 2) v = 0;
    else if (b.fold && sum - v < b.min / 2) v = sum;
    else v = Math.min(Math.max(v, a.min, sum - b.max), a.max, sum - b.min);
    const next = [...from];
    next[i] = v;
    next[i + 1] = sum - v;
    return next;
  };
  const toggle = (i: number) => {
    const side = lim(i).fold ? i : lim(i + 1).fold ? i + 1 : -1;
    if (side < 0) return;
    const other = side === i ? i + 1 : i;
    const next = [...sizes];
    const sum = sizes[i]! + sizes[i + 1]!;
    const back = restore.current[side] ?? Math.max(lim(side).min, 20);
    if (sizes[side]! > 0.01) { restore.current[side] = sizes[side]!; next[side] = 0; }
    else next[side] = Math.min(back, sum - lim(other).min);
    next[other] = sum - next[side]!;
    commit(next);
  };

  return (
    <div ref={root} className={cx("lk-panels", className)} data-direction={direction} data-dragging={active !== null || undefined} style={style}>
      {panels.map((p, i) => {
        const closed = sizes[i]! < 0.01;
        return (
          <Fragment key={i}>
            <section className={cx("lk-panels__pane", p.className)} aria-label={p.label} style={{ flex: `${sizes[i]} 1 0px` }} aria-hidden={closed || undefined} {...inertAttr(closed)}>
              {p.children}
            </section>
            {i < panels.length - 1 && (
              <div
                role="separator"
                tabIndex={0}
                className="lk-panels__bar"
                data-active={active === i || undefined}
                aria-orientation={horizontal ? "vertical" : "horizontal"}
                aria-label={`Resize ${p.label}`}
                aria-valuemin={Math.round(lim(i).fold ? 0 : lim(i).min)}
                aria-valuemax={Math.round(Math.min(lim(i).max, sizes[i]! + sizes[i + 1]! - (lim(i + 1).fold ? 0 : lim(i + 1).min)))}
                aria-valuenow={Math.round(sizes[i]!)}
                aria-valuetext={`${Math.round(sizes[i]!)}%`}
                onPointerDown={(e: PointerEvent<HTMLDivElement>) => {
                  if (e.button !== 0) return;
                  try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* synthetic pointers */ }
                  const box = root.current!;
                  const px = (horizontal ? box.clientWidth : box.clientHeight) || 1;
                  drag.current = { i, at: horizontal ? e.clientX : e.clientY, px, from: sizes, sign: horizontal && dirOf(box) === "rtl" ? -1 : 1 };
                  setActive(i);
                }}
                onPointerMove={(e) => {
                  const d = drag.current;
                  if (d) commit(shift(d.from, d.i, (((horizontal ? e.clientX : e.clientY) - d.at) / d.px) * 100 * d.sign));
                }}
                onPointerUp={() => { drag.current = null; setActive(null); }}
                onPointerCancel={() => { drag.current = null; setActive(null); }}
                onDoubleClick={() => commit(start.current.length === panels.length ? [...start.current] : initial(panels))}
                onKeyDown={(e: KeyboardEvent) => {
                  const rtl = horizontal && dirOf(root.current) === "rtl" ? -1 : 1;
                  const step = e.shiftKey ? 10 : 2;
                  const by = ({ [horizontal ? "ArrowLeft" : "ArrowUp"]: -step * rtl, [horizontal ? "ArrowRight" : "ArrowDown"]: step * rtl, Home: -100, End: 100 } as Record<string, number>)[e.key];
                  if (e.key === "Enter") { e.preventDefault(); return toggle(i); }
                  if (by === undefined) return;
                  e.preventDefault();
                  // Keys stop at the minimum; only Enter folds.
                  const a = lim(i), b = lim(i + 1), sum = sizes[i]! + sizes[i + 1]!;
                  const v = Math.min(Math.max(sizes[i]! + by, a.min, sum - b.max), a.max, sum - b.min);
                  const next = [...sizes];
                  next[i] = v;
                  next[i + 1] = sum - v;
                  commit(next);
                }}
              />
            )}
          </Fragment>
        );
      })}
    </div>
  );
}
