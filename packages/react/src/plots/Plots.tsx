import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { animate, motion } from "motion/react";
import { springs, type Tone } from "@aadi-ui/core";
import { useReducedMotion } from "../provider";
import { cx } from "../utils";
import { dateFormat, numberFormat, useElementWidth } from "../shell/internal";
import { niceTicks } from "../charts/scale";
import "../charts/charts.css";
import "./plots.css";

const ok = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

interface PlotBase {
  /** Required: names the chart for screen readers and captions its data table. */
  title: string;
  /** Text for values. Default: the locale's number format. */
  formatValue?: (v: number) => string;
  /** Locale of the default formats. */
  locale?: string;
  className?: string;
  style?: CSSProperties;
}

/** The same data as a table, for screen readers. */
function DataTable({ title, head, rows }: { title: string; head: string[]; rows: ReactNode[][] }) {
  return (
    <div className="lk-sr-only"><table>
      <caption>{title}</caption>
      <thead><tr>{head.map((h, i) => <th key={i} scope="col">{h}</th>)}</tr></thead>
      <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => (j ? <td key={j}>{c}</td> : <th key={j} scope="row">{c}</th>))}</tr>)}</tbody>
    </table></div>
  );
}

/* ------------------------------------------------------------------ Heatmap */
export interface HeatmapProps extends PlotBase {
  /** Row names, top to bottom. */
  rows: string[];
  /** Column names, start to end. */
  columns: string[];
  /** values[row][column]. null, undefined and NaN are drawn as gaps. */
  values: (number | null | undefined)[][];
  /** Colour family. Default "blue". */
  tone?: Tone;
  /** Lowest value of the scale. Default: the smallest value, or 0 if all are positive. */
  min?: number;
  /** Highest value of the scale. Default: the largest value. */
  max?: number;
  /** Print the value in each cell. Default false. */
  showValues?: boolean;
  /** Cell height in px. Default 32. */
  cellHeight?: number;
}

/** Grid of shaded cells for "when is it busiest" questions. Arrow keys read cell by cell. */
export function Heatmap({ rows, columns, values, title, tone = "blue", min, max, showValues, cellHeight = 32, formatValue, locale, className, style }: HeatmapProps) {
  const flat = values.flat().filter(ok);
  const lo = min ?? Math.min(0, ...flat);
  const hi = max ?? Math.max(...(flat.length ? flat : [1]));
  const fmt = formatValue ?? ((v: number) => numberFormat(locale).format(v));
  const [at, setAt] = useState<[number, number] | null>(null);
  const [tab, setTab] = useState<[number, number]>([0, 0]);
  const grid = useRef<HTMLDivElement>(null);
  const cell = (r: number, c: number) => { const v = values[r]?.[c]; return ok(v) ? v : null; };
  const onKeyDown = (e: KeyboardEvent) => {
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl" ? -1 : 1;
    const m = ({ ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -rtl], ArrowRight: [0, rtl], Home: [0, -999], End: [0, 999] } as Record<string, [number, number]>)[e.key];
    if (!m) return;
    e.preventDefault();
    const n: [number, number] = [clamp(tab[0] + m[0], 0, rows.length - 1), clamp(tab[1] + m[1], 0, columns.length - 1)];
    setTab(n);
    grid.current?.querySelector<HTMLElement>(`[data-rc="${n[0]}-${n[1]}"]`)?.focus();
  };
  const v = at ? cell(at[0], at[1]) : null;
  return (
    <figure className={cx("lk-chart lk-heat", className)} data-tone={tone} style={style}>
      <div ref={grid} role="grid" aria-label={title} aria-readonly="true" className="lk-heat__grid" style={{ gridTemplateColumns: `auto repeat(${columns.length}, minmax(0, 1fr))` }} onKeyDown={onKeyDown} onPointerLeave={() => setAt(null)}>
        <div role="row" className="lk-heat__row">
          <span role="columnheader" className="lk-heat__corner"><span className="lk-sr-only">{title}</span></span>
          {columns.map((c, i) => <span key={i} role="columnheader" className="lk-heat__col">{c}</span>)}
        </div>
        {rows.map((r, ri) => (
          <div role="row" className="lk-heat__row" key={ri}>
            <span role="rowheader" className="lk-heat__name">{r}</span>
            {columns.map((c, ci) => {
              const n = cell(ri, ci);
              const t = n === null || hi === lo ? 0 : clamp((n - lo) / (hi - lo), 0, 1);
              return (
                <span
                  key={ci}
                  role="gridcell"
                  data-rc={`${ri}-${ci}`}
                  data-empty={n === null || undefined}
                  data-strong={t > 0.6 || undefined}
                  tabIndex={tab[0] === ri && tab[1] === ci ? 0 : -1}
                  aria-label={`${r}, ${c}: ${n === null ? "no data" : fmt(n)}`}
                  className="lk-heat__cell lk-focusable"
                  style={{ height: cellHeight, "--_t": `${Math.round(6 + t * 94)}%`, "--_l": `${Math.round(6 + Math.min(t, 0.6) * 118)}%`, "--_d": `${Math.round(100 - Math.max(0, t - 0.6) * 60)}%` } as CSSProperties}
                  onPointerEnter={() => setAt([ri, ci])}
                  onFocus={() => { setAt([ri, ci]); setTab([ri, ci]); }}
                  onBlur={() => setAt(null)}
                >
                  {showValues && n !== null && fmt(n)}
                </span>
              );
            })}
          </div>
        ))}
      </div>
      <figcaption className="lk-heat__foot" aria-hidden="true">
        <span>{at ? <><b>{v === null ? "No data" : fmt(v)}</b> {rows[at[0]]}, {columns[at[1]]}</> : title}</span>
        <span className="lk-heat__scale">{fmt(lo)}<i />{fmt(hi)}</span>
      </figcaption>
    </figure>
  );
}

/* ------------------------------------------------------------------ CalendarHeatmap */
export interface CalendarHeatmapProps extends PlotBase {
  /** Count per day, keyed "2026-12-29". */
  values: Record<string, number>;
  /** Last day shown, "YYYY-MM-DD". */
  end: string;
  /** Weeks shown. Fewer show when there isn't room. Default 53. */
  weeks?: number;
  /** First day of the week: 0 Sunday, 1 Monday. Default 1. */
  weekStart?: 0 | 1;
  /** Colour family. Default "green". */
  tone?: Tone;
  /** What is counted, for the summary ("contributions"). Default "entries". */
  unit?: string;
}
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const day = (s: string) => { const [y, m, d] = s.split("-").map(Number); return new Date(y!, m! - 1, d!); };

/** A year of days as small squares: habits, commits, study streaks. Shows as many recent weeks as fit. */
export function CalendarHeatmap({ values, end, weeks = 53, weekStart = 1, tone = "green", unit = "entries", title, formatValue, locale, className, style }: CalendarHeatmapProps) {
  const ref = useRef<HTMLDivElement>(null);
  const width = useElementWidth(ref);
  const fit = width ? Math.max(4, Math.min(weeks, Math.floor((width - 34) / 15))) : weeks;
  const fmt = formatValue ?? ((v: number) => numberFormat(locale).format(v));
  const [hover, setHover] = useState<string | null>(null);
  const [tab, setTab] = useState(end);
  const last = day(end);
  const start = new Date(last);
  start.setDate(last.getDate() - ((last.getDay() - weekStart + 7) % 7) - (fit - 1) * 7);
  const cols = Array.from({ length: fit }, (_, w) => Array.from({ length: 7 }, (_, d) => { const x = new Date(start); x.setDate(start.getDate() + w * 7 + d); return x > last ? null : iso(x); }));
  const shown = cols.flat().filter((x): x is string => !!x);
  const nums = shown.map((d) => values[d] ?? 0);
  const peak = Math.max(1, ...nums);
  const total = nums.reduce((a, b) => a + b, 0);
  const level = (n: number) => (n <= 0 ? 0 : Math.max(1, Math.ceil((n / peak) * 4)));
  const full = dateFormat(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const active = shown.includes(tab) ? tab : end;
  const key = (e: KeyboardEvent) => {
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl" ? -1 : 1;
    const by = ({ ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7 * rtl, ArrowRight: 7 * rtl } as Record<string, number>)[e.key];
    if (!by) return;
    e.preventDefault();
    const n = shown[clamp(shown.indexOf(active) + by, 0, shown.length - 1)]!;
    setTab(n);
    ref.current?.querySelector<HTMLElement>(`[data-day="${n}"]`)?.focus();
  };
  const months: { at: number; label: string }[] = [];
  cols.forEach((c, i) => {
    const first = c.find((d) => d && day(d).getDate() <= 7);
    const prev = months[months.length - 1];
    if (first && (!prev || i - prev.at > 2)) months.push({ at: i, label: dateFormat(locale, { month: "short" }).format(day(first)) });
  });
  const show = hover ?? null;
  return (
    <figure className={cx("lk-chart lk-calheat", className)} data-tone={tone} style={style}>
      <div ref={ref} className="lk-calheat__box">
        <div className="lk-calheat__months" aria-hidden="true">{months.map((m) => <span key={m.at} style={{ insetInlineStart: 34 + m.at * 15 }}>{m.label}</span>)}</div>
        <div className="lk-calheat__days" aria-hidden="true">{[0, 2, 4].map((d) => { const x = new Date(start); x.setDate(start.getDate() + d); return <span key={d} style={{ top: d * 15 }}>{dateFormat(locale, { weekday: "short" }).format(x)}</span>; })}</div>
        <div role="group" aria-label={`${title}: ${fmt(total)} ${unit}`} className="lk-calheat__grid" onKeyDown={key} onPointerLeave={() => setHover(null)}>
          {cols.map((c, w) => (
            <div key={w}>
              {c.map((d, i) => d ? (
                <span key={d} role="img" data-day={d} data-level={level(values[d] ?? 0)} tabIndex={d === active ? 0 : -1} aria-label={`${full.format(day(d))}: ${fmt(values[d] ?? 0)} ${unit}`} className="lk-focusable" onPointerEnter={() => setHover(d)} onFocus={() => { setHover(d); setTab(d); }} onBlur={() => setHover(null)} />
              ) : <i key={i} />)}
            </div>
          ))}
        </div>
      </div>
      <figcaption className="lk-heat__foot" aria-hidden="true">
        <span>{show ? <><b>{fmt(values[show] ?? 0)}</b> {unit}, {full.format(day(show))}</> : <><b>{fmt(total)}</b> {unit}</>}</span>
        <span className="lk-calheat__key">Less{[0, 1, 2, 3, 4].map((l) => <i key={l} data-level={l} />)}More</span>
      </figcaption>
    </figure>
  );
}

/* ------------------------------------------------------------------ Gauge */
export interface GaugeZone {
  /** Upper end of the zone, in the gauge's units. */
  to: number;
  tone: Tone;
  /** Word for this range ("Good", "Poor"), shown under the value. */
  label?: string;
}
export interface GaugeProps extends PlotBase {
  value: number | null | undefined;
  /** Default 0. */
  min?: number;
  /** Default 100. */
  max?: number;
  /** Coloured ranges, lowest first. The value takes the colour of its zone. */
  zones?: GaugeZone[];
  /** Colour family without zones. Default "blue". */
  tone?: Tone;
  /** Small text under the value. Default: the zone's label. */
  caption?: ReactNode;
  /** Marks a goal on the scale. */
  target?: number;
  /** Diameter in px. Default 200. */
  size?: number;
}
const polar = (r: number, deg: number, c: number): [number, number] => [c + r * Math.cos((deg * Math.PI) / 180), c + r * Math.sin((deg * Math.PI) / 180)];
const arc = (r: number, a: number, b: number, c: number) => {
  const [x1, y1] = polar(r, a, c), [x2, y2] = polar(r, b, c);
  return `M${x1.toFixed(2)} ${y1.toFixed(2)}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
};

/** 270° gauge for one number on a known scale: air quality, storage, score. */
export function Gauge({ value, min = 0, max = 100, zones, tone = "blue", caption, target, size = 200, title, formatValue, locale, className, style }: GaugeProps) {
  const has = ok(value);
  const v = has ? clamp(value, min, max) : min;
  const reduced = useReducedMotion();
  const span = max - min || 1;
  const t = (v - min) / span;
  const zone = zones?.find((z) => v <= z.to) ?? zones?.[zones.length - 1];
  const c = size / 2, w = size * 0.085, r = c - w / 2 - 2;
  const fmt = formatValue ?? ((n: number) => numberFormat(locale, { maximumFractionDigits: 1 }).format(n));
  const cap = caption ?? zone?.label;
  const deg = (n: number) => 135 + (clamp((n - min) / span, 0, 1)) * 270;
  return (
    <figure className={cx("lk-chart lk-gauge", className)} style={{ width: size, ...style }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="meter" aria-label={title} aria-valuemin={min} aria-valuemax={max} aria-valuenow={has ? value : undefined} aria-valuetext={has ? `${fmt(value)}${typeof cap === "string" ? `, ${cap}` : ""}` : "No data"}>
        <path d={arc(r, 135, 405, c)} className="lk-gauge__track" strokeWidth={w} />
        {zones?.map((z, i) => {
          const a = deg(i ? zones[i - 1]!.to : min) + (i ? 1.6 : 0), b = deg(z.to) - (i < zones.length - 1 ? 1.6 : 0);
          return b > a ? <path key={i} d={arc(r, a, b, c)} data-tone={z.tone} className="lk-gauge__zone" strokeWidth={w} /> : null;
        })}
        {zones?.length && [[135, zones[0]!.tone], [405, zones[zones.length - 1]!.tone]].map(([a, tn]) => { const [x, y] = polar(r, a as number, c); return <circle key={a} cx={x} cy={y} r={w / 2} data-tone={tn} className="lk-gauge__end" />; })}
        {has && !zones && <motion.path d={arc(r, 135, 405, c)} data-tone={tone} className="lk-gauge__fill" strokeWidth={w} pathLength={1} initial={reduced ? false : { strokeDasharray: "0 2" }} animate={{ strokeDasharray: `${t} 2`, opacity: t > 0 ? 1 : 0 }} transition={reduced ? { duration: 0 } : { type: "spring", ...springs.surface }} />}
        {ok(target) && (() => { const [x1, y1] = polar(r - w * 0.75, deg(target), c), [x2, y2] = polar(r + w * 0.75, deg(target), c); return <line x1={x1} y1={y1} x2={x2} y2={y2} className="lk-gauge__target" />; })()}
        {has && zones && (
          <motion.g initial={reduced ? false : { rotate: 0 }} animate={{ rotate: t * 270 }} style={{ transformOrigin: `${c}px ${c}px`, transformBox: "view-box" } as CSSProperties} transition={reduced ? { duration: 0 } : { type: "spring", ...springs.surface }}>
            <circle cx={polar(r, 135, c)[0]} cy={polar(r, 135, c)[1]} r={w * 0.72} data-tone={zone?.tone} className="lk-gauge__knob" />
          </motion.g>
        )}
      </svg>
      <figcaption className="lk-gauge__mid" aria-hidden="true">
        <b style={{ fontSize: size * 0.2 }}>{has ? fmt(value) : "—"}</b>
        {cap && <span data-tone={zone?.tone ?? undefined} data-zone={zone ? true : undefined}>{cap}</span>}
      </figcaption>
      <span className="lk-gauge__ends" aria-hidden="true"><i>{fmt(min)}</i><i>{fmt(max)}</i></span>
    </figure>
  );
}

/* ------------------------------------------------------------------ RadarChart */
export interface RadarSeries {
  name: string;
  /** One value per axis, in the same order. */
  values: (number | null | undefined)[];
  tone?: Tone;
}
export interface RadarChartProps extends PlotBase {
  /** Axis names, clockwise from the top. At least three. */
  axes: string[];
  /** Up to three read well. */
  series: RadarSeries[];
  /** Value at the outer ring. Default: a round number above the largest value. */
  max?: number;
  /** Diameter of the plot in px. Default 260. */
  size?: number;
}
const TONES: Tone[] = ["blue", "orange", "purple", "teal", "pink"];

/** Radar chart for comparing a few things on the same qualities. */
export function RadarChart({ axes, series, max, size = 260, title, formatValue, locale, className, style }: RadarChartProps) {
  const [focus, setFocus] = useState<number | null>(null);
  const reduced = useReducedMotion();
  const pad = 46, box = size + pad * 2, c = box / 2, R = size / 2;
  const nums = series.flatMap((s) => s.values).filter(ok);
  const ticks = niceTicks(0, max ?? Math.max(1, ...nums), 4).filter((x) => x > 0);
  const top = max ?? ticks[ticks.length - 1]!;
  const fmt = formatValue ?? ((n: number) => numberFormat(locale).format(n));
  const at = (i: number, v: number): [number, number] => polar((clamp(v, 0, top) / top) * R, -90 + (360 / axes.length) * i, c);
  const poly = (f: (i: number) => number) => axes.map((_, i) => at(i, f(i)).map((n) => n.toFixed(1)).join(",")).join(" ");
  return (
    <figure className={cx("lk-chart lk-radar", className)} style={style}>
      <svg viewBox={`0 0 ${box} ${box}`} width={box} aria-hidden="true">
        {ticks.map((t) => <polygon key={t} points={poly(() => t)} className="lk-radar__ring" />)}
        {axes.map((a, i) => {
          const [x, y] = at(i, top), [lx, ly] = polar(R + 16, -90 + (360 / axes.length) * i, c);
          return <g key={a}><line x1={c} y1={c} x2={x} y2={y} className="lk-radar__ring" /><text x={lx} y={ly} className="lk-chart__axis" textAnchor={Math.abs(lx - c) < 12 ? "middle" : lx > c ? "start" : "end"} dominantBaseline="middle">{a}</text></g>;
        })}
        {series.map((s, si) => (
          <motion.g key={s.name} data-tone={s.tone ?? TONES[si % TONES.length]} className="lk-radar__series" data-dim={(focus !== null && focus !== si) || undefined} initial={reduced ? false : { scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", ...springs.surface, delay: reduced ? 0 : si * 0.08 }} style={{ transformOrigin: `${c}px ${c}px`, transformBox: "view-box" } as CSSProperties}>
            <polygon points={poly((i) => (ok(s.values[i]) ? s.values[i]! : 0))} />
            {axes.map((a, i) => ok(s.values[i]) && <circle key={a} cx={at(i, s.values[i]!)[0]} cy={at(i, s.values[i]!)[1]} r="3.5" />)}
          </motion.g>
        ))}
      </svg>
      {series.length > 1 && (
        <ul className="lk-plot__legend" aria-hidden="true">{series.map((s, i) => <li key={s.name} data-tone={s.tone ?? TONES[i % TONES.length]} onPointerEnter={() => setFocus(i)} onPointerLeave={() => setFocus(null)}><i />{s.name}</li>)}</ul>
      )}
      <DataTable title={title} head={["Quality", ...series.map((s) => s.name)]} rows={axes.map((a, i) => [a, ...series.map((s) => (ok(s.values[i]) ? fmt(s.values[i]!) : "no data"))])} />
    </figure>
  );
}

/* ------------------------------------------------------------------ ScatterChart */
export interface ScatterPoint {
  id: string;
  label: string;
  x: number;
  y: number;
  /** Makes it a bubble chart: area follows this number. */
  size?: number;
  tone?: Tone;
}
export interface ScatterChartProps extends PlotBase {
  points: ScatterPoint[];
  /** Name of the horizontal axis. */
  xLabel: string;
  /** Name of the vertical axis. */
  yLabel: string;
  /** Text for x values. */
  formatX?: (v: number) => string;
  /** Text for y values. */
  formatY?: (v: number) => string;
  /** Default 280. */
  height?: number;
  /** Called when a point is pressed. */
  onSelect?: (point: ScatterPoint) => void;
}
/** Ticks that don't force zero: scatter plots compare positions, not lengths. */
function rangeTicks(a: number, b: number): number[] {
  if (a === b) { a -= 1; b += 1; }
  const raw = (b - a) / 4, p = 10 ** Math.floor(Math.log10(raw));
  const s = [1, 2, 2.5, 5, 10].map((m) => m * p).find((x) => x >= raw)!;
  const out: number[] = [];
  for (let v = Math.floor(a / s) * s; v <= Math.ceil(b / s) * s + s / 2; v += s) out.push(Number(v.toPrecision(12)));
  return out;
}

/** Scatter or bubble chart. The nearest point answers the pointer, so small dots are easy to hit. */
export function ScatterChart({ points, xLabel, yLabel, title, formatX, formatY, formatValue, height = 280, onSelect, locale, className, style }: ScatterChartProps) {
  const ref = useRef<HTMLDivElement>(null);
  const width = useElementWidth(ref) ?? 480;
  const [at, setAt] = useState<number | null>(null);
  const def = formatValue ?? ((v: number) => numberFormat(locale).format(v));
  const fx = formatX ?? def, fy = formatY ?? def;
  const pts = useMemo(() => points.filter((p) => ok(p.x) && ok(p.y)).sort((a, b) => (b.size ?? 0) - (a.size ?? 0)), [points]);
  const byX = useMemo(() => pts.map((_, i) => i).sort((a, b) => pts[a]!.x - pts[b]!.x), [pts]);
  const xs = pts.length ? rangeTicks(Math.min(...pts.map((p) => p.x)), Math.max(...pts.map((p) => p.x))) : [0, 1];
  const ys = pts.length ? rangeTicks(Math.min(...pts.map((p) => p.y)), Math.max(...pts.map((p) => p.y))) : [0, 1];
  const L = 52, B = 40, T = 12, Rr = 14, w = Math.max(80, width - L - Rr), h = height - T - B;
  const X = (v: number) => L + ((v - xs[0]!) / (xs[xs.length - 1]! - xs[0]!)) * w;
  const Y = (v: number) => T + h - ((v - ys[0]!) / (ys[ys.length - 1]! - ys[0]!)) * h;
  const big = Math.max(1, ...pts.map((p) => p.size ?? 0));
  const rad = (p: ScatterPoint) => (p.size === undefined ? 5.5 : 5 + 17 * Math.sqrt(Math.max(0, p.size) / big));
  const sel = at === null ? null : pts[at]!;
  return (
    <figure className={cx("lk-chart lk-scatter", className)} style={style}>
      <div
        ref={ref}
        className="lk-chart__plot lk-focusable"
        role="application"
        aria-roledescription="chart"
        aria-label={`${title}. ${pts.length} points. Use the arrow keys to go through them.`}
        tabIndex={0}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
          let best = -1, d = 34;
          pts.forEach((p, i) => { const n = Math.hypot(X(p.x) - px, Y(p.y) - py) - rad(p); if (n < d) { d = n; best = i; } });
          setAt(best < 0 ? null : best);
        }}
        onPointerLeave={() => setAt(null)}
        onBlur={() => setAt(null)}
        onClick={() => sel && onSelect?.(sel)}
        onKeyDown={(e) => {
          const by = ({ ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 } as Record<string, number>)[e.key];
          if (by && pts.length) { e.preventDefault(); const i = at === null ? (by > 0 ? -1 : 0) : byX.indexOf(at); setAt(byX[(i + by + byX.length) % byX.length]!); }
          else if (e.key === "Enter" && sel) onSelect?.(sel);
          else if (e.key === "Escape") setAt(null);
        }}
      >
        <svg width={width} height={height} className="lk-chart__svg" aria-hidden="true">
          {ys.map((t) => <g key={t}><line x1={L} x2={L + w} y1={Y(t)} y2={Y(t)} className="lk-chart__grid" /><text x={L - 8} y={Y(t)} textAnchor="end" dominantBaseline="middle" className="lk-chart__axis">{fy(t)}</text></g>)}
          {xs.map((t) => <text key={t} x={X(t)} y={T + h + 16} textAnchor="middle" className="lk-chart__axis">{fx(t)}</text>)}
          <text x={L + w} y={height - 4} textAnchor="end" className="lk-scatter__name">{xLabel}</text>
          {pts.map((p, i) => <circle key={p.id} cx={X(p.x)} cy={Y(p.y)} r={rad(p)} data-tone={p.tone ?? "blue"} data-on={at === i || undefined} data-dim={(at !== null && at !== i) || undefined} className="lk-scatter__dot" />)}
        </svg>
        <span className="lk-scatter__y" aria-hidden="true">{yLabel}</span>
        {sel && <div className="lk-scatter__tip lk-glass" aria-hidden="true" data-below={Y(sel.y) < 80 || undefined} style={{ left: clamp(X(sel.x), 80, Math.max(80, width - 80)), top: Y(sel.y) + (Y(sel.y) < 80 ? rad(sel) + 8 : -rad(sel) - 8) }}><b>{sel.label}</b><span>{xLabel}: {fx(sel.x)}</span><span>{yLabel}: {fy(sel.y)}</span></div>}
        <span className="lk-sr-only" role="status">{sel ? `${sel.label}. ${xLabel} ${fx(sel.x)}, ${yLabel} ${fy(sel.y)}` : ""}</span>
      </div>
      <DataTable title={title} head={["Point", xLabel, yLabel]} rows={byX.map((i) => [pts[i]!.label, fx(pts[i]!.x), fy(pts[i]!.y)])} />
    </figure>
  );
}

/* ------------------------------------------------------------------ ActivityRings */
export interface ActivityRing {
  label: string;
  value: number;
  goal: number;
  tone?: Tone;
  /** Unit after the numbers ("min", "₹"). */
  unit?: string;
}
export interface ActivityRingsProps extends PlotBase {
  /** Outermost first. Up to four read well. */
  rings: ActivityRing[];
  /** Diameter in px. Default 180. */
  size?: number;
  /** List of labels and numbers beside the rings. Default true. */
  legend?: boolean;
  /** Content in the middle. */
  children?: ReactNode;
}

/** Nested goal rings. Going past the goal keeps going round, with a shadow where it overlaps. */
export function ActivityRings({ rings, size = 180, legend = true, children, title, formatValue, locale, className, style }: ActivityRingsProps) {
  const fmt = formatValue ?? ((n: number) => numberFormat(locale).format(n));
  const w = Math.min(size * 0.11, (size * 0.38) / Math.max(1, rings.length)), gap = 3;
  return (
    <figure className={cx("lk-chart lk-rings", className)} style={style} aria-label={title}>
      <div className="lk-rings__plot" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
          {rings.map((r, i) => <Ring key={r.label} ring={r} c={size / 2} r={size / 2 - w / 2 - i * (w + gap)} w={w} delay={i * 0.12} tone={r.tone ?? (["pink", "green", "teal", "orange"] as Tone[])[i % 4]!} />)}
        </svg>
        {children && <div className="lk-rings__mid">{children}</div>}
      </div>
      <ul className={legend ? "lk-rings__legend" : "lk-sr-only"}>
        {rings.map((r, i) => <li key={r.label} data-tone={r.tone ?? (["pink", "green", "teal", "orange"] as Tone[])[i % 4]}><span>{r.label}</span><b>{fmt(ok(r.value) ? r.value : 0)}<small> / {fmt(r.goal)}{r.unit ? ` ${r.unit}` : ""}</small></b></li>)}
      </ul>
    </figure>
  );
}
function Ring({ ring, c, r, w, delay, tone }: { ring: ActivityRing; c: number; r: number; w: number; delay: number; tone: Tone }) {
  const reduced = useReducedMotion();
  const to = ring.goal > 0 && ok(ring.value) ? Math.max(0, ring.value / ring.goal) : 0;
  const [t, setT] = useState(reduced ? to : 0);
  const now = useRef(t);
  const id = useId();
  useEffect(() => {
    if (reduced) { now.current = to; setT(to); return; }
    const a = animate(now.current, to, { type: "spring", stiffness: 60, damping: 18, delay, onUpdate: (v) => { now.current = v; setT(v); } });
    return () => a.stop();
  }, [to, reduced, delay]);
  const p = Math.max(0, t), len = 2 * Math.PI * r;
  const [x, y] = polar(r, -90 + p * 360, c);
  return (
    <g data-tone={tone}>
      <circle cx={c} cy={c} r={r} className="lk-rings__track" strokeWidth={w} />
      {p > 0.001 && <circle cx={c} cy={c} r={r} className="lk-rings__fill" strokeWidth={w} strokeDasharray={`${Math.min(1, p) * len} ${len}`} transform={`rotate(${-90 + Math.max(0, p - 1) * 360} ${c} ${c})`} />}
      {p >= 1 && <><filter id={id} x="-100%" y="-100%" width="300%" height="300%"><feDropShadow dx="0" dy="0" stdDeviation={w * 0.16} floodOpacity="0.45" /></filter><circle cx={x} cy={y} r={w / 2} className="lk-rings__cap" filter={`url(#${id})`} /></>}
      {p >= 1 && <path d={arc(r, -90 + p * 360 - 24, -90 + p * 360 - 0.01, c)} className="lk-rings__fill" strokeWidth={w} />}
    </g>
  );
}
