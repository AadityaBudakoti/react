import { useId, useMemo, useState, type CSSProperties, type KeyboardEvent } from "react";
import { motion } from "motion/react";
import type { Tone } from "@lib/core";
import { useReducedMotion } from "../../provider";
import { useControllableState } from "../../hooks";
import { cx } from "../../utils";
import { numberFormat } from "../internal";
import "../../charts/charts.css";
import "./charts.css";

export interface DonutDatum {
  /** Unique id (default: the label). */
  id?: string;
  /** Slice name. */
  label: string;
  /** Size of the slice. Zero is listed (0%) but not drawn; negative, null and NaN are left out and noted in the data table. */
  value: number | null | undefined;
  /** Colour family. Default: blue, orange, teal, purple, pink, green… in turn. */
  tone?: Tone;
}

export interface DonutChartProps {
  /** Required: names the chart for screen readers and captions the data table. */
  title: string;
  data: DonutDatum[];
  /** donut (default): a ring with the total in the middle. pie: a full disc. */
  variant?: "donut" | "pie";
  /** Diameter in px (default 200). */
  size?: number;
  /** Ring thickness as a fraction of the radius (donut only, default 0.32). */
  thickness?: number;
  /** Slices smaller than this share (0–1) go into "Other" (default 0.03). */
  minShare?: number;
  /** Most slices drawn before the rest go into "Other" (default 6). */
  maxSlices?: number;
  /** Name of the grouped slice (default "Other"). */
  otherLabel?: string;
  /** Text above the total in the middle (default "Total"). */
  centerLabel?: string;
  /** Full value text. Default: the locale's number format. */
  formatValue?: (v: number) => string;
  /** Locale for numbers and percentages. */
  locale?: string;
  /** Legend beside the chart (default), below it, or none. */
  legend?: "side" | "bottom" | "none";
  /** Highlighted slice id (controlled). */
  value?: string | null;
  /** Initially highlighted slice when uncontrolled. */
  defaultValue?: string | null;
  /** Called as the pointer or keyboard moves between slices (null when it leaves). */
  onValueChange?: (id: string | null) => void;
  className?: string;
  style?: CSSProperties;
}

const TONES: Tone[] = ["blue", "orange", "teal", "purple", "pink", "green", "indigo", "yellow", "red"];

function arc(cx: number, cy: number, r0: number, r1: number, a0: number, a1: number): string {
  // Angles in radians, 0 = 12 o'clock, clockwise. A full circle is drawn as two halves.
  if (a1 - a0 >= Math.PI * 2 - 1e-6) {
    const mid = a0 + Math.PI;
    return arc(cx, cy, r0, r1, a0, mid) + arc(cx, cy, r0, r1, mid, a0 + Math.PI * 2);
  }
  const p = (r: number, a: number) => `${(cx + r * Math.sin(a)).toFixed(2)},${(cy - r * Math.cos(a)).toFixed(2)}`;
  const large = a1 - a0 > Math.PI ? 1 : 0;
  if (r0 <= 0) return `M${cx},${cy}L${p(r1, a0)}A${r1},${r1} 0 ${large} 1 ${p(r1, a1)}Z`;
  return `M${p(r1, a0)}A${r1},${r1} 0 ${large} 1 ${p(r1, a1)}L${p(r0, a1)}A${r0},${r0} 0 ${large} 0 ${p(r0, a0)}Z`;
}

/**
 * Donut or pie chart: total in the middle, hover or ← → highlights a slice (its value and share replace
 * the total), small slices grouped into "Other", and a legend with values and percentages.
 */
export function DonutChart({
  title,
  data,
  variant = "donut",
  size = 200,
  thickness = 0.32,
  minShare = 0.03,
  maxSlices = 6,
  otherLabel = "Other",
  centerLabel = "Total",
  formatValue,
  locale,
  legend = "side",
  value,
  defaultValue = null,
  onValueChange,
  className,
  style,
}: DonutChartProps) {
  const reduced = useReducedMotion();
  const uid = useId();
  const [active, setActive] = useControllableState<string | null>(value, defaultValue, onValueChange, "DonutChart");
  const [announce, setAnnounce] = useState("");
  const fmt = useMemo(() => formatValue ?? ((v: number) => numberFormat(locale).format(v)), [formatValue, locale]);
  const pct = (v: number) => numberFormat(locale, { style: "percent", maximumFractionDigits: v > 0 && v < 0.01 ? 1 : 0 }).format(v);

  const { slices, total, excluded, zeros } = useMemo(() => {
    const rows = data.map((d, i) => ({ id: d.id ?? d.label, label: d.label, value: d.value, tone: d.tone ?? TONES[i % TONES.length]! }));
    const valid = rows.filter((r) => typeof r.value === "number" && Number.isFinite(r.value) && r.value > 0) as Array<{ id: string; label: string; value: number; tone: Tone }>;
    const zeros = rows.filter((r) => r.value === 0);
    const excluded = rows.filter((r) => !(typeof r.value === "number" && Number.isFinite(r.value) && r.value >= 0));
    const total = valid.reduce((s, r) => s + r.value, 0);
    const big = valid.filter((r) => r.value / total >= minShare);
    const keep = [...big].sort((a, b) => b.value - a.value).slice(0, Math.max(1, maxSlices));
    const keepIds = new Set(keep.map((k) => k.id));
    const rest = valid.filter((r) => !keepIds.has(r.id));
    const ordered = valid.filter((r) => keepIds.has(r.id));
    // Grouping one slice into "Other" helps nobody: keep it as itself.
    const slices = rest.length === 1 ? [...ordered, rest[0]!] : rest.length > 1 ? [...ordered, { id: "__other", label: `${otherLabel} (${rest.length})`, value: rest.reduce((s, r) => s + r.value, 0), tone: "gray" as Tone, members: rest }] : ordered;
    return { slices: slices as Array<{ id: string; label: string; value: number; tone: Tone; members?: typeof rest }>, total, excluded, zeros };
  }, [data, minShare, maxSlices, otherLabel]);

  const R = size / 2;
  const r0 = variant === "pie" ? 0 : R * (1 - Math.min(0.9, Math.max(0.1, thickness)));
  let acc = 0;
  const geo = slices.map((s) => {
    const a0 = (acc / total) * Math.PI * 2;
    acc += s.value;
    const a1 = (acc / total) * Math.PI * 2;
    return { ...s, a0, a1, mid: (a0 + a1) / 2 };
  });
  const cur = geo.find((g) => g.id === active) ?? null;

  const pick = (id: string | null, speak = false) => {
    setActive(id);
    const g = geo.find((x) => x.id === id);
    if (speak && g) setAnnounce(`${g.label}: ${fmt(g.value)}, ${pct(g.value / total)}`);
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!geo.length) return;
    const i = geo.findIndex((g) => g.id === active);
    let n = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") n = i < 0 ? 0 : (i + 1) % geo.length;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") n = i < 0 ? geo.length - 1 : (i - 1 + geo.length) % geo.length;
    else if (e.key === "Home") n = 0;
    else if (e.key === "End") n = geo.length - 1;
    else if (e.key === "Escape") {
      pick(null);
      return;
    } else return;
    e.preventDefault();
    pick(geo[n]!.id, true);
  };

  const legendRows = [...geo, ...zeros.map((z, i) => ({ id: z.id ?? z.label, label: z.label, value: 0, tone: z.tone ?? TONES[(geo.length + i) % TONES.length]!, a0: 0, a1: 0, mid: 0, zero: true }))];

  return (
    <figure className={cx("lk-chart lk-donut", className)} style={style} data-legend={legend} data-still={reduced || undefined}>
      <figcaption className="lk-sr-only">{title}</figcaption>
      <div
        className="lk-chart__plot lk-focusable"
        style={{ width: size, height: size }}
        tabIndex={0}
        role="group"
        aria-label={`${title}. Total ${fmt(total)}. Use arrow keys to read slices.`}
        onKeyDown={onKey}
        onBlur={() => pick(defaultValue)}
        onPointerLeave={(e) => e.pointerType !== "touch" && pick(defaultValue)}
      >
        <motion.svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          aria-hidden="true"
          initial={reduced ? false : { opacity: 0, scale: 0.94, rotate: -24 }}
          animate={{ opacity: 1, scale: 1, rotate: 0 }}
          transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 160, damping: 22 }}
          style={{ overflow: "visible" }}
        >
          {total <= 0 ? (
            <circle className="lk-donut__empty" cx={R} cy={R} r={(R + r0) / 2} strokeWidth={Math.max(2, R - r0)} />
          ) : (
            geo.map((g) => {
              const isOn = active === g.id;
              const push = isOn && geo.length > 1 ? 5 : 0;
              return (
                <path
                  key={g.id}
                  d={arc(R, R, r0, R - 2, g.a0, g.a1)}
                  className="lk-donut__slice"
                  data-tone={g.tone}
                  data-active={isOn || undefined}
                  data-dim={(active !== null && !isOn) || undefined}
                  style={{ transform: `translate(${(Math.sin(g.mid) * push).toFixed(2)}px, ${(-Math.cos(g.mid) * push).toFixed(2)}px)` }}
                  onPointerEnter={(e) => e.pointerType !== "touch" && pick(g.id)}
                  onPointerDown={() => pick(g.id, true)}
                />
              );
            })
          )}
        </motion.svg>
        {variant === "donut" && (
          <div className="lk-donut__center" aria-hidden="true">
            <span className="lk-donut__clabel">{cur ? cur.label : centerLabel}</span>
            <span className="lk-donut__cvalue" style={{ fontSize: Math.max(14, Math.round(size / 9)) }}>
              {total <= 0 ? "—" : fmt(cur ? cur.value : total)}
            </span>
            {cur && <span className="lk-donut__cpct">{pct(cur.value / total)}</span>}
          </div>
        )}
      </div>
      {legend !== "none" && (
        <ul className="lk-donut__legend" aria-hidden="true">
          {legendRows.map((g) => (
            <li
              key={g.id}
              className="lk-donut__li"
              data-tone={g.tone}
              data-active={active === g.id || undefined}
              data-dim={(active !== null && active !== g.id) || undefined}
              onPointerEnter={() => !("zero" in g) && pick(g.id)}
              onPointerLeave={() => pick(defaultValue)}
            >
              <span className="lk-donut__sw" />
              <span className="lk-donut__name" title={g.label}>
                {g.label}
              </span>
              <span className="lk-donut__val">{fmt(g.value)}</span>
              <span className="lk-donut__pct">{total > 0 ? pct(g.value / total) : "—"}</span>
            </li>
          ))}
        </ul>
      )}
      <div className="lk-sr-only" aria-live="polite">
        {announce}
      </div>
      <table className="lk-sr-only" aria-describedby={`${uid}-note`}>
        <caption>{title}</caption>
        <thead>
          <tr>
            <th scope="col">Slice</th>
            <th scope="col">Value</th>
            <th scope="col">Share</th>
          </tr>
        </thead>
        <tbody>
          {geo.map((g) => (
            <tr key={g.id}>
              <th scope="row">{g.members ? `${g.label}: ${g.members.map((m) => `${m.label} ${fmt(m.value)}`).join(", ")}` : g.label}</th>
              <td>{fmt(g.value)}</td>
              <td>{pct(g.value / total)}</td>
            </tr>
          ))}
          {zeros.map((z) => (
            <tr key={z.id ?? z.label}>
              <th scope="row">{z.label}</th>
              <td>{fmt(0)}</td>
              <td>{pct(0)}</td>
            </tr>
          ))}
          <tr>
            <th scope="row">Total</th>
            <td>{fmt(total)}</td>
            <td>{total > 0 ? pct(1) : "—"}</td>
          </tr>
        </tbody>
      </table>
      <p id={`${uid}-note`} className="lk-sr-only">
        {excluded.length ? `Not shown (negative or missing): ${excluded.map((x) => x.label).join(", ")}.` : ""}
      </p>
    </figure>
  );
}
