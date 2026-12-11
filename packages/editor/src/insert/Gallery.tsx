import { useRef, useState } from "react";
import type { ReactNode } from "react";
import { cx } from "@aadi-ui/react";
import "./insert.css";

export interface GalleryItem {
  id: string;
  label: string;
  icon: ReactNode;
}
export interface GalleryGroup {
  label: string;
  items: GalleryItem[];
}

export interface GalleryProps {
  /** Groups of items (shapes, charts…). */
  groups: GalleryGroup[];
  /** Called with the id of the item picked. */
  onPick: (id: string) => void;
  /** Grid columns. Default 4. */
  columns?: number;
  /** Accessible name for the whole gallery. */
  label: string;
  /** Extra class on the root element. */
  className?: string;
  /** Tile size in px. */
  tileSize?: number;
}

/** A grid of insertable things (shapes, charts). Arrow keys move across groups. */
export function Gallery({ groups, onPick, columns = 5, label, className, tileSize = 44 }: GalleryProps) {
  const flat = groups.flatMap((g) => g.items);
  const [focus, setFocus] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const go = (i: number) => {
    const n = Math.max(0, Math.min(flat.length - 1, i));
    setFocus(n);
    ref.current?.querySelectorAll<HTMLButtonElement>("[data-tile]")[n]?.focus();
  };
  // Row-aware vertical movement: find the item in the same column in the next/prev row.
  const pos = (() => {
    const out: Array<{ g: number; r: number; c: number }> = [];
    groups.forEach((g, gi) => g.items.forEach((_, j) => out.push({ g: gi, r: Math.floor(j / columns), c: j % columns })));
    return out;
  })();
  const vertical = (dir: 1 | -1) => {
    const cur = pos[focus];
    if (!cur) return;
    const rows = pos.map((p, i) => ({ ...p, i })).filter((p) => (p.g === cur.g && p.r === cur.r + dir) || (dir === 1 ? p.g === cur.g + 1 && p.r === 0 : p.g === cur.g - 1));
    if (!rows.length) return;
    const targetRow = dir === 1 ? rows.filter((p) => p.g === rows[0]!.g && p.r === rows[0]!.r) : rows.filter((p) => p.g === rows[rows.length - 1]!.g && p.r === rows[rows.length - 1]!.r);
    const best = targetRow.reduce((a, b) => (Math.abs(b.c - cur.c) < Math.abs(a.c - cur.c) ? b : a));
    go(best.i);
  };
  let idx = -1;
  return (
    <div
      ref={ref}
      className={cx("lk-gallery", className)}
      role="group"
      aria-label={label}
      onKeyDown={(e) => {
        const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
        if (e.key === "ArrowRight") go(focus + (rtl ? -1 : 1));
        else if (e.key === "ArrowLeft") go(focus + (rtl ? 1 : -1));
        else if (e.key === "ArrowDown") vertical(1);
        else if (e.key === "ArrowUp") vertical(-1);
        else if (e.key === "Home") go(0);
        else if (e.key === "End") go(flat.length - 1);
        else return;
        e.preventDefault();
      }}
    >
      {groups.map((g) => (
        <div key={g.label} className="lk-gallery__group" role="group" aria-label={g.label}>
          <div className="lk-sym__label" aria-hidden="true">{g.label}</div>
          <div className="lk-gallery__grid" style={{ gridTemplateColumns: `repeat(${columns}, ${tileSize}px)` }}>
            {g.items.map((it) => {
              idx++;
              const i = idx;
              return (
                <button
                  key={it.id}
                  type="button"
                  data-tile=""
                  className="lk-gallery__tile lk-focusable"
                  style={{ width: tileSize, height: tileSize }}
                  aria-label={it.label}
                  title={it.label}
                  tabIndex={i === focus ? 0 : -1}
                  onFocus={() => setFocus(i)}
                  onClick={() => onPick(it.id)}
                >
                  {it.icon}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

const S = (d: string, fill = true) => (
  <svg viewBox="0 0 32 32" aria-hidden="true" className="lk-shape" data-fill={fill || undefined}>
    <path d={d} />
  </svg>
);

/** Pages-like default shapes. Ids are stable; map them to your own shape engine. */
export const defaultShapes: GalleryGroup[] = [
  {
    label: "Basic",
    items: [
      { id: "rect", label: "Rectangle", icon: S("M5 7h22v18H5z") },
      { id: "rounded", label: "Rounded Rectangle", icon: S("M10 7h12a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5H10a5 5 0 0 1-5-5v-8a5 5 0 0 1 5-5z") },
      { id: "oval", label: "Oval", icon: S("M16 6a11 10 0 1 1 0 20 11 10 0 1 1 0-20z") },
      { id: "triangle", label: "Triangle", icon: S("M16 5 28 26H4z") },
      { id: "diamond", label: "Diamond", icon: S("M16 4 28 16 16 28 4 16z") },
      { id: "pentagon", label: "Pentagon", icon: S("M16 4 28 13l-4.6 14H8.6L4 13z") },
      { id: "line", label: "Line", icon: S("M5 27 27 5", false) },
      { id: "arrowLine", label: "Arrow", icon: S("M5 27 25 7M17 6.5h8.5V15", false) },
    ],
  },
  {
    label: "Arrows & Callouts",
    items: [
      { id: "arrowRight", label: "Right Arrow", icon: S("M4 12h14V6l10 10-10 10v-6H4z") },
      { id: "arrowDouble", label: "Double Arrow", icon: S("M3 16l8-8v5h10V8l8 8-8 8v-5H11v5z") },
      { id: "chevron", label: "Chevron", icon: S("M5 6h14l8 10-8 10H5l8-10z") },
      { id: "callout", label: "Speech Bubble", icon: S("M7 6h18a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H15l-6 5v-5H7a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3z") },
      { id: "star", label: "Star", icon: S("M16 4l3.7 7.6 8.3 1.2-6 5.9 1.4 8.3L16 23l-7.4 3.9L10 18.7 4 12.8l8.3-1.2z") },
      { id: "heart", label: "Heart", icon: S("M16 27S4 19.5 4 11.8A6 6 0 0 1 16 9a6 6 0 0 1 12 2.8C28 19.5 16 27 16 27z") },
      { id: "cloud", label: "Cloud", icon: S("M9 25a6 6 0 0 1-.6-12A8 8 0 0 1 24 12.5a6.3 6.3 0 0 1-.5 12.5z") },
      { id: "textbox", label: "Text Box", icon: S("M5 7h22v18H5zM10 12h12M16 12v9", false) },
    ],
  },
];

const C = (body: ReactNode) => (
  <svg viewBox="0 0 32 32" aria-hidden="true" className="lk-chartico">
    {body}
  </svg>
);
const k = ["var(--lk-blue)", "var(--lk-teal)", "var(--lk-orange)", "var(--lk-pink)"];

/** Default chart types. */
export const defaultCharts: GalleryGroup[] = [
  {
    label: "2D",
    items: [
      { id: "column", label: "Column", icon: C(<>{[[6, 14], [12, 8], [18, 18], [24, 11]].map(([x, h], i) => <rect key={i} x={x} y={27 - h!} width="4" height={h} rx="1" fill={k[0]} />)}</>) },
      { id: "columnStacked", label: "Stacked Column", icon: C(<>{[[6, 9, 6], [12, 6, 8], [18, 11, 6], [24, 5, 9]].map(([x, a, b], i) => <g key={i}><rect x={x} y={27 - a!} width="4" height={a} fill={k[0]} /><rect x={x} y={27 - a! - b!} width="4" height={b} rx="1" fill={k[1]} /></g>)}</>) },
      { id: "bar", label: "Bar", icon: C(<>{[[6, 14], [12, 20], [18, 9], [24, 16]].map(([y, w], i) => <rect key={i} x="5" y={y} width={w} height="4" rx="1" fill={k[0]} />)}</>) },
      { id: "line", label: "Line", icon: C(<><path d="M4 23 11 15l6 4 11-12" fill="none" stroke={k[0]} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /><path d="M4 26 11 21l6 1 11-6" fill="none" stroke={k[2]} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></>) },
      { id: "area", label: "Area", icon: C(<path d="M4 27V20l7-7 6 4 11-10v20z" fill={k[1]} opacity="0.85" />) },
      { id: "pie", label: "Pie", icon: C(<><path d="M16 16V5a11 11 0 0 1 10.5 14.2z" fill={k[0]} /><path d="M16 16l10.5 3.2A11 11 0 0 1 8 23.6z" fill={k[1]} /><path d="M16 16 8 23.6A11 11 0 0 1 16 5z" fill={k[2]} /></>) },
      { id: "donut", label: "Donut", icon: C(<><circle cx="16" cy="16" r="9" fill="none" stroke={k[0]} strokeWidth="5" strokeDasharray="30 100" /><circle cx="16" cy="16" r="9" fill="none" stroke={k[3]} strokeWidth="5" strokeDasharray="0 30 20 100" /><circle cx="16" cy="16" r="9" fill="none" stroke={k[1]} strokeWidth="5" strokeDasharray="0 50 7 100" /></>) },
      { id: "scatter", label: "Scatter", icon: C(<>{[[7, 22], [11, 17], [14, 20], [18, 12], [22, 14], [25, 8], [9, 25]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2" fill={k[i % 2 ? 0 : 2]} />)}</>) },
    ],
  },
];
