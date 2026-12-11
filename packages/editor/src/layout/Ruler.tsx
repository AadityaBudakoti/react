import { useMemo, useRef, useState } from "react";
import { Tooltip, cx } from "@aadi-ui/react";
import { fromPx, formatLength, PX, snapPx } from "./units";
import type { Unit } from "./units";
import "./layout.css";

export type TabType = "left" | "center" | "right" | "decimal";
export interface TabStop {
  /** px from the left margin. */
  pos: number;
  type: TabType;
}
export interface Indents {
  /** First-line indent, px from the left margin (can be negative for a hanging indent ≥ -left). */
  firstLine: number;
  /** Left indent, px from the left margin. */
  left: number;
  /** Right indent, px from the right margin (inward). */
  right: number;
}

export interface RulerProps {
  /** Page width in px (at 100%). */
  pageWidth: number;
  /** Left margin in px. */
  marginLeft: number;
  /** Right margin in px. */
  marginRight: number;
  /** First-line, left and right indents in px. */
  indents: Indents;
  /** Called with new indents while a marker moves. */
  onIndentsChange: (i: Indents) => void;
  /** Tab stops. */
  tabs: TabStop[];
  /** Called with the new tab stops (click adds, drag off removes). */
  onTabsChange: (t: TabStop[]) => void;
  /** Unit for numbers and spoken values (cm, in, pt). */
  unit: Unit;
  /** Display scale (zoom). 1 = 100%. */
  scale?: number;
  /** Extra class on the root element. */
  className?: string;
}

const TAB_LABEL: Record<TabType, string> = { left: "Left tab", center: "Centre tab", right: "Right tab", decimal: "Decimal tab" };
const TAB_ORDER: TabType[] = ["left", "center", "right", "decimal"];

function TabGlyph({ type }: { type: TabType }) {
  const d = { left: "M4 2v8h6", center: "M7 2v8M2 10h10", right: "M10 2v8H4", decimal: "M7 2v8M2 10h10" }[type];
  return (
    <svg viewBox="0 0 14 12" aria-hidden="true" className="lk-ruler__tabglyph">
      <path d={d} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="square" />
      {type === "decimal" && <circle cx="10.5" cy="5.5" r="1.2" fill="currentColor" />}
    </svg>
  );
}

/**
 * Horizontal ruler with draggable first-line, left and right indents and tab stops.
 * Click the track to add a tab of the selected type; drag a tab off the ruler to
 * remove it. Every marker is a keyboard slider (arrows, Shift for big steps; Delete
 * removes a tab). Alt/Option while dragging turns off snapping.
 */
export function Ruler({ pageWidth, marginLeft, marginRight, indents, onIndentsChange, tabs, onTabsChange, unit, scale = 1, className }: RulerProps) {
  const [tabType, setTabType] = useState<TabType>("left");
  const [drag, setDrag] = useState<{ label: string; x: number; removing?: boolean } | null>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const tabsRef = useRef(tabs);
  tabsRef.current = tabs;
  const text = pageWidth - marginLeft - marginRight; // text column width at 100%
  const step = snapPx(unit);
  const minText = PX.in * 0.5;

  const ticks = useMemo(() => {
    const out: Array<{ x: number; major: boolean; label?: string; half?: boolean }> = [];
    const per = unit === "in" ? 8 : unit === "pt" ? 6 : 4; // subdivisions per labelled unit
    const unitPx = unit === "in" ? PX.in : unit === "pt" ? PX.pt * 36 : PX.cm;
    const sub = unitPx / per;
    // Labels count from the left margin, negative into the margin like Pages.
    const start = Math.ceil(-marginLeft / sub);
    const end = Math.floor((pageWidth - marginLeft) / sub);
    for (let i = start; i <= end; i++) {
      const major = i % per === 0;
      const half = !major && per % 2 === 0 && i % (per / 2) === 0;
      const n = Math.abs(i / per) * (unit === "pt" ? 36 : 1);
      out.push({ x: marginLeft + i * sub, major, half, label: major && i !== 0 ? String(n) : undefined });
    }
    return out;
  }, [unit, marginLeft, pageWidth]);

  const snap = (px: number, alt: boolean) => (alt ? px : Math.round(px / step) * step);
  const clampIndents = (i: Indents): Indents => {
    const left = Math.max(-marginLeft, Math.min(text - i.right - minText, i.left));
    const firstLine = Math.max(-marginLeft, Math.min(text - i.right - minText / 2, i.firstLine));
    const right = Math.max(-marginRight, Math.min(text - Math.max(left, firstLine) - minText, i.right));
    return { firstLine, left, right };
  };

  const rtlOf = (el: Element) => getComputedStyle(el).direction === "rtl";
  const xFromEvent = (clientX: number) => {
    const r = trackRef.current!.getBoundingClientRect();
    const rtl = rtlOf(trackRef.current!);
    return ((rtl ? r.right - clientX : clientX - r.left) / scale) - marginLeft;
  };

  const startDrag = (
    e: React.PointerEvent,
    onMove: (x: number, alt: boolean, dy: number) => string | null,
    onEnd?: (dy: number) => void,
  ) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    const el = e.currentTarget as HTMLElement;
    el.setPointerCapture(e.pointerId);
    const sy = e.clientY;
    const move = (ev: PointerEvent) => {
      const dy = Math.abs(ev.clientY - sy);
      const label = onMove(xFromEvent(ev.clientX), ev.altKey, dy);
      setDrag(label ? { label, x: xFromEvent(ev.clientX) + marginLeft, removing: label === "Remove" } : null);
    };
    const up = (ev: PointerEvent) => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      setDrag(null);
      onEnd?.(Math.abs(ev.clientY - sy));
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
  };

  const keyNudge = (e: React.KeyboardEvent, apply: (delta: number) => void, onDelete?: () => void) => {
    const rtl = rtlOf(e.currentTarget);
    const big = e.shiftKey ? step * 4 : step;
    const map: Record<string, number> = { ArrowRight: rtl ? -big : big, ArrowLeft: rtl ? big : -big, ArrowUp: big, ArrowDown: -big };
    if (e.key in map) {
      e.preventDefault();
      apply(map[e.key]!);
    } else if ((e.key === "Delete" || e.key === "Backspace") && onDelete) {
      e.preventDefault();
      onDelete();
    }
  };

  const val = (px: number) => formatLength(px, unit);
  const S = (n: number) => n * scale;

  // Tab helpers: keep sorted and unique.
  const setTabs = (t: TabStop[]) => onTabsChange([...t].sort((a, b) => a.pos - b.pos).filter((x, i, arr) => i === 0 || Math.abs(x.pos - arr[i - 1]!.pos) > 1));

  return (
    <div className={cx("lk-ruler", className)} style={{ width: S(pageWidth) }} role="group" aria-label="Ruler">
      <Tooltip label={`${TAB_LABEL[tabType]} — click to change`}>
        <button
          type="button"
          className="lk-ruler__tabtype lk-focusable"
          aria-label={`Tab type: ${TAB_LABEL[tabType]}. Click the ruler to add.`}
          onClick={() => setTabType(TAB_ORDER[(TAB_ORDER.indexOf(tabType) + 1) % TAB_ORDER.length]!)}
        >
          <TabGlyph type={tabType} />
        </button>
      </Tooltip>
      <div
        ref={trackRef}
        className="lk-ruler__track"
        onPointerDown={(e) => {
          if (e.button !== 0 || e.target !== e.currentTarget) return;
          const x = snap(xFromEvent(e.clientX), e.altKey);
          if (x <= 0 || x >= text - indents.right) return;
          setTabs([...tabs, { pos: x, type: tabType }]);
        }}
      >
        <span className="lk-ruler__margin" style={{ insetInlineStart: 0, width: S(marginLeft) }} aria-hidden="true" />
        <span className="lk-ruler__margin" style={{ insetInlineEnd: 0, width: S(marginRight) }} aria-hidden="true" />
        <span className="lk-ruler__ticks" aria-hidden="true">
          {ticks.map((t, i) => (
            <span key={i} className="lk-ruler__tick" data-major={t.major || undefined} data-half={t.half || undefined} style={{ insetInlineStart: S(t.x) }}>
              {t.label && <span className="lk-ruler__num">{t.label}</span>}
            </span>
          ))}
        </span>

        {/* First-line indent: down-pointing triangle on top. */}
        <span
          className="lk-ruler__marker lk-ruler__marker--first lk-focusable"
          style={{ insetInlineStart: S(marginLeft + indents.firstLine) }}
          role="slider"
          tabIndex={0}
          aria-label="First line indent"
          aria-valuenow={Number(fromPx(indents.firstLine, unit).toFixed(2))}
          aria-valuetext={val(indents.firstLine)}
          aria-valuemin={Number(fromPx(-marginLeft, unit).toFixed(2))}
          aria-valuemax={Number(fromPx(text - indents.right, unit).toFixed(2))}
          onPointerDown={(e) =>
            startDrag(e, (x, alt) => {
              const next = clampIndents({ ...indents, firstLine: snap(x, alt) });
              onIndentsChange(next);
              return `First line ${val(next.firstLine)}`;
            })
          }
          onKeyDown={(e) => keyNudge(e, (d) => onIndentsChange(clampIndents({ ...indents, firstLine: indents.firstLine + d })))}
        />
        {/* Left indent: up-pointing triangle; the box under it moves first + left together. */}
        <span
          className="lk-ruler__marker lk-ruler__marker--left lk-focusable"
          style={{ insetInlineStart: S(marginLeft + indents.left) }}
          role="slider"
          tabIndex={0}
          aria-label="Left indent"
          aria-valuenow={Number(fromPx(indents.left, unit).toFixed(2))}
          aria-valuetext={val(indents.left)}
          aria-valuemin={Number(fromPx(-marginLeft, unit).toFixed(2))}
          aria-valuemax={Number(fromPx(text - indents.right, unit).toFixed(2))}
          onPointerDown={(e) =>
            startDrag(e, (x, alt) => {
              const next = clampIndents({ ...indents, left: snap(x, alt) });
              onIndentsChange(next);
              return `Left indent ${val(next.left)}`;
            })
          }
          onKeyDown={(e) => keyNudge(e, (d) => onIndentsChange(clampIndents({ ...indents, left: indents.left + d })))}
        />
        <span
          className="lk-ruler__marker lk-ruler__marker--both"
          style={{ insetInlineStart: S(marginLeft + indents.left) }}
          aria-hidden="true"
          title="Move indents together"
          onPointerDown={(e) => {
            const gap = indents.firstLine - indents.left;
            startDrag(e, (x, alt) => {
              const left = snap(x, alt);
              const next = clampIndents({ ...indents, left, firstLine: left + gap });
              onIndentsChange(next);
              return `Indent ${val(next.left)}`;
            });
          }}
        />
        {/* Right indent */}
        <span
          className="lk-ruler__marker lk-ruler__marker--right lk-focusable"
          style={{ insetInlineStart: S(marginLeft + text - indents.right) }}
          role="slider"
          tabIndex={0}
          aria-label="Right indent"
          aria-valuenow={Number(fromPx(indents.right, unit).toFixed(2))}
          aria-valuetext={val(indents.right)}
          aria-valuemin={Number(fromPx(-marginRight, unit).toFixed(2))}
          aria-valuemax={Number(fromPx(text - indents.left, unit).toFixed(2))}
          onPointerDown={(e) =>
            startDrag(e, (x, alt) => {
              const next = clampIndents({ ...indents, right: text - snap(x, alt) });
              onIndentsChange(next);
              return `Right indent ${val(next.right)}`;
            })
          }
          onKeyDown={(e) => keyNudge(e, (d) => onIndentsChange(clampIndents({ ...indents, right: indents.right - d })))}
        />

        {tabs.map((t, i) => (
          <span
            key={`${i}-${t.type}`}
            className="lk-ruler__tab lk-focusable"
            data-type={t.type}
            style={{ insetInlineStart: S(marginLeft + t.pos) }}
            role="slider"
            tabIndex={0}
            aria-label={`${TAB_LABEL[t.type]} stop`}
            aria-roledescription="tab stop"
            aria-valuenow={Number(fromPx(t.pos, unit).toFixed(2))}
            aria-valuetext={`${val(t.pos)}. Delete to remove.`}
            aria-valuemin={0}
            aria-valuemax={Number(fromPx(text, unit).toFixed(2))}
            onDoubleClick={() => {
              const next = tabs.slice();
              next[i] = { ...t, type: TAB_ORDER[(TAB_ORDER.indexOf(t.type) + 1) % TAB_ORDER.length]! };
              onTabsChange(next);
            }}
            onPointerDown={(e) =>
              startDrag(
                e,
                (x, alt, dy) => {
                  if (dy > 24) return "Remove";
                  const next = tabs.slice();
                  next[i] = { ...t, pos: Math.max(0, Math.min(text, snap(x, alt))) };
                  onTabsChange(next);
                  return `${TAB_LABEL[t.type]} ${val(next[i]!.pos)}`;
                },
                (dy) => {
                  if (dy > 24) setTabs(tabsRef.current.filter((_, j) => j !== i));
                  else setTabs(tabsRef.current);
                },
              )
            }
            onKeyDown={(e) =>
              keyNudge(
                e,
                (d) => {
                  const next = tabs.slice();
                  next[i] = { ...t, pos: Math.max(0, Math.min(text, t.pos + d)) };
                  onTabsChange(next);
                },
                () => {
                  const sib = (e.currentTarget.previousElementSibling as HTMLElement | null) ?? null;
                  onTabsChange(tabs.filter((_, j) => j !== i));
                  sib?.focus();
                },
              )
            }
          >
            <TabGlyph type={t.type} />
          </span>
        ))}
        {drag && (
          <span className="lk-ruler__bubble" data-removing={drag.removing || undefined} style={{ insetInlineStart: S(drag.x) }} aria-hidden="true">
            {drag.label}
          </span>
        )}
      </div>
    </div>
  );
}
