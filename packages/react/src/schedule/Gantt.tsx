import { useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import type { Tone } from "@aadi-ui/core";
import { useNow } from "../hooks";
import { cx } from "../utils";
import { dateFormat, numberFormat } from "../shell/internal";
import { daysBetween, dayStart, isoDay, plus, toDate } from "./dates";
import "./schedule.css";

export interface GanttTask {
  id: string;
  label: string;
  /** First day, "YYYY-MM-DD". */
  start: string;
  /** Last day, included. Leave out for a milestone. */
  end?: string;
  /** Done, 0–1. */
  progress?: number;
  tone?: Tone;
  /** Tasks with the same group are listed under its name. */
  group?: string;
  /** Ids this task waits for: drawn as arrows. */
  dependsOn?: string[];
}
export interface GanttProps {
  tasks: GanttTask[];
  /** Called when a bar is moved or resized. Leave out for a read-only chart. */
  onTaskChange?: (id: string, dates: { start: string; end?: string }) => void;
  /** Called when a bar is pressed without dragging. */
  onTaskSelect?: (task: GanttTask) => void;
  /** Width of one day. "day" 40 px, "week" 18 px (default), "month" 6 px. */
  zoom?: "day" | "week" | "month";
  /** Accessible name of the chart. */
  "aria-label": string;
  locale?: string;
  /** Current time in ms, for tests and previews. */
  now?: number;
  className?: string;
  style?: CSSProperties;
}
const ROW = 44;
const PX = { day: 40, week: 18, month: 6 };

/** Timeline of tasks with progress, milestones and dependencies. Drag bars to move them, or use the arrow keys (Shift changes the end). */
export function Gantt({ tasks, onTaskChange, onTaskSelect, zoom = "week", locale, now, className, style, ...rest }: GanttProps) {
  const clock = useNow(3600000, now === undefined);
  const today = (now ?? clock) === null ? null : new Date((now ?? clock)!);
  const px = PX[zoom];
  const [draft, setDraft] = useState<{ id: string; a: number; b: number } | null>(null);
  const drag = useRef<{ id: string; x: number; mode: "move" | "start" | "end"; moved: boolean; sign: number } | null>(null);
  const rows = useMemo(() => {
    const out: ({ kind: "group"; label: string } | { kind: "task"; task: GanttTask })[] = [];
    const groups = [...new Set(tasks.map((t) => t.group ?? ""))];
    for (const g of groups) { if (g) out.push({ kind: "group", label: g }); for (const t of tasks) if ((t.group ?? "") === g) out.push({ kind: "task", task: t }); }
    return out;
  }, [tasks]);
  const ds = tasks.flatMap((t) => [toDate(t.start), toDate(t.end ?? t.start)]);
  const min = ds.length ? new Date(Math.min(...ds.map(Number))) : dayStart(new Date(2026, 0, 1));
  const max = ds.length ? new Date(Math.max(...ds.map(Number))) : min;
  const from = plus(min, -Math.ceil(56 / px));
  const total = Math.max(daysBetween(from, max) + Math.ceil(120 / px), Math.ceil(480 / px));
  const at = (t: GanttTask) => {
    let a = daysBetween(from, toDate(t.start)), b = daysBetween(from, toDate(t.end ?? t.start)) + 1;
    if (draft?.id === t.id) { a += draft.a; b += draft.b; }
    return { a, b: Math.max(b, a + 1) };
  };
  const fmt = (d: Date) => dateFormat(locale, { day: "numeric", month: "short" }).format(d);
  const save = (t: GanttTask, a: number, b: number) => {
    const s = plus(toDate(t.start), a), e = plus(toDate(t.end ?? t.start), b);
    if (a || b) onTaskChange?.(t.id, { start: isoDay(s > e ? e : s), end: t.end ? isoDay(e < s ? s : e) : undefined });
  };
  const months: { x: number; w: number; label: string }[] = [];
  for (let d = new Date(from.getFullYear(), from.getMonth(), 1); daysBetween(from, d) < total; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) {
    const x = Math.max(0, daysBetween(from, d)), e = Math.min(total, daysBetween(from, new Date(d.getFullYear(), d.getMonth() + 1, 1)));
    if (e > x) months.push({ x, w: e - x, label: dateFormat(locale, { month: "long", year: "numeric" }).format(d) });
  }
  const marks = Array.from({ length: total }, (_, i) => plus(from, i)).map((d, i) => ({ d, i })).filter(({ d }) => zoom === "day" || (zoom === "week" ? d.getDay() === 1 : d.getDate() === 1 || d.getDate() === 15));
  const y = new Map<string, number>();
  rows.forEach((r, i) => r.kind === "task" && y.set(r.task.id, i * ROW + ROW / 2));
  const links = tasks.flatMap((t) => (t.dependsOn ?? []).map((id) => {
    const p = tasks.find((x) => x.id === id);
    if (!p) return null;
    const x1 = at(p).b * px, x2 = at(t).a * px, y1 = y.get(p.id)!, y2 = y.get(t.id)!;
    const late = at(p).b > at(t).a;
    const bend = x2 - x1 >= 18 ? `H${x2 - 10}V${y2}H${x2 - 4}` : `H${x1 + 9}V${y2 > y1 ? y2 - ROW / 2 : y2 + ROW / 2}H${x2 - 11}V${y2}H${x2 - 4}`;
    return { id: `${id}-${t.id}`, d: `M${x1} ${y1}${bend}`, late };
  })).filter((l) => !!l);
  const down = (e: PointerEvent<HTMLElement>, t: GanttTask, mode: "move" | "start" | "end") => {
    if (!onTaskChange || e.button !== 0) return;
    e.stopPropagation();
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* synthetic pointers */ }
    drag.current = { id: t.id, x: e.clientX, mode, moved: false, sign: getComputedStyle(e.currentTarget).direction === "rtl" ? -1 : 1 };
  };
  const move = (e: PointerEvent, t: GanttTask) => {
    const d = drag.current;
    if (!d || d.id !== t.id) return;
    const n = Math.round(((e.clientX - d.x) * d.sign) / px);
    if (Math.abs(e.clientX - d.x) > 3) d.moved = true;
    const len = daysBetween(toDate(t.start), toDate(t.end ?? t.start));
    setDraft({ id: t.id, a: d.mode === "end" ? 0 : d.mode === "start" ? Math.min(n, len) : n, b: d.mode === "start" ? 0 : d.mode === "end" ? Math.max(n, -len) : n });
  };
  const up = (t: GanttTask) => { if (drag.current && draft?.id === t.id) save(t, draft.a, draft.b); drag.current && (drag.current.id = ""); setDraft(null); };
  const key = (e: KeyboardEvent, t: GanttTask) => {
    if (!onTaskChange) return;
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl" ? -1 : 1;
    const n = e.key === "ArrowLeft" ? -rtl : e.key === "ArrowRight" ? rtl : 0;
    if (!n) return;
    e.preventDefault();
    const len = daysBetween(toDate(t.start), toDate(t.end ?? t.start));
    if (e.shiftKey && t.end) { if (len + n >= 0) save(t, 0, n); } else save(t, n, n);
  };
  return (
    <div className={cx("lk-gantt", className)} role="group" style={{ "--_row": `${ROW}px`, "--_day": `${px}px`, ...style } as CSSProperties} {...rest}>
      <div className="lk-gantt__names">
        <span className="lk-gantt__head">Task</span>
        {rows.map((r, i) => (r.kind === "group" ? <span key={i} className="lk-gantt__group">{r.label}</span> : <span key={i} className="lk-gantt__name" title={r.task.label}>{r.task.label}</span>))}
      </div>
      <div className="lk-gantt__scroll" tabIndex={0} role="group" aria-label="Timeline">
        <div className="lk-gantt__plot" style={{ width: total * px }}>
          <div className="lk-gantt__head" aria-hidden="true">
            {months.map((m) => <span key={m.x} className="lk-gantt__month" style={{ insetInlineStart: m.x * px, width: m.w * px }}><b>{m.w * px > 72 ? m.label : ""}</b></span>)}
            {marks.map(({ d, i }) => <span key={i} className="lk-gantt__mark" style={{ insetInlineStart: i * px }}>{numberFormat(locale).format(d.getDate())}</span>)}
          </div>
          <div className="lk-gantt__body" style={{ height: rows.length * ROW }}>
            {marks.map(({ i }) => <i key={i} className="lk-gantt__line" style={{ insetInlineStart: i * px }} />)}
            {today && daysBetween(from, today) >= 0 && daysBetween(from, today) < total && <i className="lk-gantt__today" style={{ insetInlineStart: (daysBetween(from, today) + today.getHours() / 24) * px }} />}
            <svg className="lk-gantt__links" width={total * px} height={rows.length * ROW} aria-hidden="true">
              {links.map((l) => <g key={l.id} data-late={l.late || undefined}><path d={l.d} /><path d={`M${l.d.match(/H(-?[\d.]+)$/)![1]} ${l.d.match(/V(-?[\d.]+)H-?[\d.]+$/)![1]}m-4 -3.5 4 3.5-4 3.5`} /></g>)}
            </svg>
            {rows.map((r, i) => {
              if (r.kind === "group") return <span key={i} className="lk-gantt__band" style={{ top: i * ROW }} />;
              const t = r.task, { a, b } = at(t);
              const s = plus(from, a), e = plus(from, b - 1);
              const pr = Math.min(1, Math.max(0, t.progress ?? 0));
              const name = `${t.label}, ${t.end ? `${fmt(s)} to ${fmt(e)}` : `milestone ${fmt(s)}`}${t.progress !== undefined ? `, ${numberFormat(locale, { style: "percent" }).format(pr)} done` : ""}`;
              const common = { "data-tone": t.tone ?? "blue", "data-drag": draft?.id === t.id || undefined, "aria-label": name, onKeyDown: (ev: KeyboardEvent) => key(ev, t), onPointerMove: (ev: PointerEvent) => move(ev, t), onPointerUp: () => up(t), onPointerCancel: () => { drag.current = null; setDraft(null); }, onClick: () => { if (!drag.current?.moved) onTaskSelect?.(t); drag.current = null; } };
              return t.end ? (
                <button key={t.id} type="button" className="lk-gantt__bar lk-focusable" style={{ top: i * ROW + 8, insetInlineStart: a * px + 1, width: (b - a) * px - 2 }} data-edit={!!onTaskChange || undefined} {...common} onPointerDown={(ev) => down(ev, t, "move")}>
                  <span className="lk-gantt__done" style={{ width: `${pr * 100}%` }} />
                  {(b - a) * px > 84 && <span className="lk-gantt__text">{draft?.id === t.id ? `${fmt(s)} – ${fmt(e)}` : t.label}</span>}
                  {onTaskChange && <><span className="lk-gantt__edge" data-side="start" onPointerDown={(ev) => down(ev, t, "start")} /><span className="lk-gantt__edge" data-side="end" onPointerDown={(ev) => down(ev, t, "end")} /></>}
                </button>
              ) : (
                <button key={t.id} type="button" className="lk-gantt__mile lk-focusable" style={{ top: i * ROW + ROW / 2 - 11, insetInlineStart: (a + 0.5) * px - 11 }} data-edit={!!onTaskChange || undefined} {...common} onPointerDown={(ev) => down(ev, t, "move")}><span /></button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
