import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import type { Tone } from "@aadi-ui/core";
import { useControllableState, useNow } from "../hooks";
import { cx } from "../utils";
import { dateFormat, Icon, useElementWidth } from "../shell/internal";
import { Button } from "../button/Button";
import { Popover } from "../primitives/Popover";
import { SegmentedControl } from "../primitives/SegmentedControl";
import { daysBetween, dayStart, isoDay, plus, sameDay, toDate, weekOf } from "./dates";
import "./schedule.css";

export interface CalendarEvent {
  id: string;
  title: string;
  /** Date, ISO date-time, or "YYYY-MM-DD". */
  start: Date | string;
  /** End (exclusive for times, inclusive for all-day). Default: one hour, or one day. */
  end?: Date | string;
  allDay?: boolean;
  tone?: Tone;
  /** Shown under the time in the week view. */
  location?: string;
}
export type CalendarView = "month" | "week";

export interface EventCalendarProps {
  events: CalendarEvent[];
  /** Day in view, "YYYY-MM-DD" (controlled). */
  date?: string;
  /** Starting day when uncontrolled. Default: today. */
  defaultDate?: string;
  /** Called when the day in view changes. */
  onDateChange?: (date: string) => void;
  /** Month or week (controlled). */
  view?: CalendarView;
  /** Default "month". */
  defaultView?: CalendarView;
  onViewChange?: (view: CalendarView) => void;
  /** Called when an event is pressed. */
  onEventSelect?: (event: CalendarEvent) => void;
  /** Called when an empty day or time slot is pressed: start a new event there. */
  onSlotSelect?: (start: Date, allDay: boolean) => void;
  /** 0 Sunday, 1 Monday. Default 1. */
  weekStart?: 0 | 1;
  /** Hours shown in the week view, [from, to]. Default [7, 21]. Earlier and later events are pulled to the edge. */
  hours?: [number, number];
  /** Locale for names and times. Default: the browser's. */
  locale?: string;
  /** Current time in ms, for tests and previews. Default: the clock. */
  now?: number;
  /** Extra controls at the end of the header. */
  actions?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

interface Ev { e: CalendarEvent; s: Date; t: Date; all: boolean }
const norm = (e: CalendarEvent): Ev | null => {
  const s = toDate(e.start);
  if (Number.isNaN(s.getTime())) return null;
  const all = !!e.allDay;
  let t = e.end ? toDate(e.end) : all ? s : new Date(s.getTime() + 3600000);
  if (Number.isNaN(t.getTime()) || t < s) t = s;
  return { e, s, t, all };
};
/** An event ending exactly at midnight doesn't count for the next day. */
const lastDay = (v: Ev) => dayStart(v.all ? v.t : new Date(Math.max(v.s.getTime(), v.t.getTime() - 1)));
const onDay = (v: Ev, d: Date) => dayStart(v.s) <= d && lastDay(v) >= d;

/** Month and week calendar for events. Works at any width: on phones the month shows dots and lists the chosen day. */
export function EventCalendar({ events, date: dateProp, defaultDate, onDateChange, view: viewProp, defaultView = "month", onViewChange, onEventSelect, onSlotSelect, weekStart = 1, hours = [7, 21], locale, now, actions, className, style }: EventCalendarProps) {
  const clock = useNow(60000, now === undefined);
  const nowMs = now ?? clock;
  const today = nowMs === null ? null : dayStart(new Date(nowMs));
  const [date, setDate] = useControllableState(dateProp, defaultDate ?? "", onDateChange, "EventCalendar");
  const [view, setView] = useControllableState<CalendarView>(viewProp, defaultView, onViewChange, "EventCalendar view");
  const cur = date ? toDate(date) : today ?? new Date(2026, 0, 1);
  const root = useRef<HTMLDivElement>(null);
  const width = useElementWidth(root);
  const small = width !== null && width < 560;
  const evs = useMemo(() => events.map(norm).filter((x): x is Ev => !!x).sort((a, b) => +b.all - +a.all || a.s.getTime() - b.s.getTime() || b.t.getTime() - a.t.getTime()), [events]);
  const go = (n: number) => setDate(isoDay(view === "month" ? new Date(cur.getFullYear(), cur.getMonth() + n, 1) : plus(cur, 7 * n)));
  const from = view === "month" ? weekOf(new Date(cur.getFullYear(), cur.getMonth(), 1), weekStart) : weekOf(cur, weekStart);
  const time = (d: Date) => dateFormat(locale, { hour: "numeric", minute: "2-digit" }).format(d);
  const long = (d: Date) => dateFormat(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(d);
  const title = view === "month" ? dateFormat(locale, { month: "long", year: "numeric" }).format(cur) : `${dateFormat(locale, { day: "numeric", month: "short" }).format(from)} – ${dateFormat(locale, { day: "numeric", month: "short", year: "numeric" }).format(plus(from, 6))}`;
  const chip = (v: Ev, extra?: string) => (
    <button key={v.e.id} type="button" className={cx("lk-ecal__chip lk-focusable", extra)} data-tone={v.e.tone ?? "blue"} data-all={v.all || undefined} tabIndex={-1} onClick={() => onEventSelect?.(v.e)} aria-label={`${v.e.title}, ${v.all ? "all day" : `${time(v.s)} to ${time(v.t)}`}`}>
      {!v.all && <i aria-hidden="true" />}<span>{v.e.title}</span>{!v.all && <time>{time(v.s)}</time>}
    </button>
  );
  return (
    <div ref={root} className={cx("lk-ecal", className)} data-small={small || undefined} style={style}>
      <header className="lk-ecal__head">
        <h2 aria-live="polite">{title}</h2>
        <div className="lk-ecal__nav">
          <Button size="sm" variant="plain" iconOnly aria-label={view === "month" ? "Previous month" : "Previous week"} onClick={() => go(-1)}><span className="lk-ecal__arrow"><Icon.chevronLeft /></span></Button>
          <Button size="sm" variant="tinted" tone="gray" magnetic={false} disabled={!today} onClick={() => today && setDate(isoDay(today))}>Today</Button>
          <Button size="sm" variant="plain" iconOnly aria-label={view === "month" ? "Next month" : "Next week"} onClick={() => go(1)}><span className="lk-ecal__arrow"><Icon.chevronRight /></span></Button>
        </div>
        <SegmentedControl aria-label="Calendar view" value={view} onValueChange={setView} options={[{ value: "month", label: "Month" }, { value: "week", label: "Week" }]} />
        {actions}
      </header>
      {view === "month"
        ? <Month {...{ from, cur, today, evs, small, setDate, onSlotSelect, chip, long, locale }} />
        : <Week {...{ from, cur, today, nowMs, evs, small, hours, setDate, onSlotSelect, onEventSelect, chip, time, long, locale }} />}
    </div>
  );
}

function Month({ from, cur, today, evs, small, setDate, onSlotSelect, chip, long, locale }: { from: Date; cur: Date; today: Date | null; evs: Ev[]; small: boolean; setDate: (d: string) => void; onSlotSelect?: EventCalendarProps["onSlotSelect"]; chip: (v: Ev) => ReactNode; long: (d: Date) => string; locale?: string }) {
  const grid = useRef<HTMLDivElement>(null);
  const move = useRef(false);
  const rows = Math.ceil((daysBetween(from, new Date(cur.getFullYear(), cur.getMonth() + 1, 0)) + 1) / 7);
  const days = Array.from({ length: rows * 7 }, (_, i) => plus(from, i));
  const max = small ? 0 : 3;
  useEffect(() => {
    if (!move.current) return;
    move.current = false;
    grid.current?.querySelector<HTMLElement>('[data-day][tabindex="0"]')?.focus();
  });
  const key = (e: KeyboardEvent, d: Date) => {
    if ((e.target as HTMLElement).dataset.day === undefined) return;
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl" ? -1 : 1;
    const by = ({ ArrowLeft: -rtl, ArrowRight: rtl, ArrowUp: -7, ArrowDown: 7 } as Record<string, number>)[e.key];
    const to = by ? plus(d, by) : e.key === "PageUp" ? new Date(d.getFullYear(), d.getMonth() - 1, d.getDate()) : e.key === "PageDown" ? new Date(d.getFullYear(), d.getMonth() + 1, d.getDate()) : null;
    if (!to) return;
    e.preventDefault();
    move.current = true;
    setDate(isoDay(to));
  };
  const today_ = evs.filter((v) => onDay(v, dayStart(cur)));
  return (
    <>
      <div ref={grid} role="grid" aria-label="Month" className="lk-ecal__month">
        <div role="row" className="lk-ecal__wk">{days.slice(0, 7).map((d) => <span key={+d} role="columnheader" aria-label={dateFormat(locale, { weekday: "long" }).format(d)}>{dateFormat(locale, { weekday: small ? "narrow" : "short" }).format(d)}</span>)}</div>
        {Array.from({ length: rows }, (_, r) => (
          <div role="row" key={r} className="lk-ecal__row">
            {days.slice(r * 7, r * 7 + 7).map((d) => {
              const list = evs.filter((v) => onDay(v, d));
              const show = list.length > max ? list.slice(0, Math.max(0, max - 1)) : list;
              const sel = sameDay(d, cur);
              return (
                <div role="gridcell" key={+d} className="lk-ecal__cell" data-out={d.getMonth() !== cur.getMonth() || undefined} aria-selected={sel} onKeyDown={(e) => key(e, d)} onClick={(e) => { if (e.target === e.currentTarget) { setDate(isoDay(d)); if (!small) onSlotSelect?.(d, true); } }}>
                  <button type="button" data-day={isoDay(d)} className="lk-ecal__num lk-focusable" tabIndex={sel ? 0 : -1} aria-current={today && sameDay(d, today) ? "date" : undefined} aria-label={`${long(d)}, ${list.length === 0 ? "no events" : list.length === 1 ? "1 event" : `${list.length} events`}`} onClick={() => { if (sel && !small) onSlotSelect?.(d, true); setDate(isoDay(d)); }}>{d.getDate()}</button>
                  {small ? list.length > 0 && <span className="lk-ecal__dots" aria-hidden="true">{list.slice(0, 3).map((v) => <i key={v.e.id} data-tone={v.e.tone ?? "blue"} />)}</span> : show.map((v) => chip(v))}
                  {!small && list.length > max && (
                    <Popover label={long(d)} content={<div className="lk-ecal__more"><b>{long(d)}</b>{list.map((v) => chip(v))}</div>}>
                      <button type="button" className="lk-ecal__plus lk-focusable" tabIndex={-1}>{list.length - show.length} more</button>
                    </Popover>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
      {small && <Agenda title={long(cur)} list={today_} chip={chip} onAdd={onSlotSelect && (() => onSlotSelect(dayStart(cur), true))} />}
      {!small && <Agenda hidden title={long(cur)} list={today_} chip={chip} />}
    </>
  );
}

/** The chosen day's events: visible on phones, and the way keyboard users reach events in the grid. */
function Agenda({ title, list, chip, onAdd, hidden }: { title: string; list: Ev[]; chip: (v: Ev, c?: string) => ReactNode; onAdd?: () => void; hidden?: boolean }) {
  const ref = useRef<HTMLUListElement>(null);
  useEffect(() => ref.current?.querySelectorAll("button").forEach((b) => (b.tabIndex = 0)));
  if (hidden && !list.length) return null;
  return (
    <section className="lk-ecal__agenda" data-reveal={hidden || undefined} aria-label={`Events on ${title}`}>
      <h3>{title}</h3>
      {list.length ? <ul ref={ref}>{list.map((v) => <li key={v.e.id}>{chip(v, "lk-ecal__chip--row")}</li>)}</ul> : <p>No events</p>}
      {onAdd && <Button size="sm" variant="tinted" magnetic={false} onClick={onAdd}>Add event</Button>}
    </section>
  );
}

/** Overlapping events share the width: each gets a lane, and a group splits into as many lanes as it needs. */
function lanes(list: Ev[]) {
  const out: { v: Ev; lane: number; of: number }[] = [];
  let group: { v: Ev; lane: number; of: number }[] = [];
  let ends: number[] = [];
  let until = -Infinity;
  const flush = () => { group.forEach((g) => (g.of = ends.length)); out.push(...group); group = []; ends = []; until = -Infinity; };
  for (const v of list) {
    const s = v.s.getTime(), t = Math.max(v.t.getTime(), s + 20 * 60000);
    if (s >= until) flush();
    let lane = ends.findIndex((e) => e <= s);
    if (lane < 0) { lane = ends.length; ends.push(t); } else ends[lane] = t;
    until = Math.max(until, t);
    group.push({ v, lane, of: 1 });
  }
  flush();
  return out;
}

function Week({ from, cur, today, nowMs, evs, small, hours, setDate, onSlotSelect, onEventSelect, chip, time, long, locale }: { from: Date; cur: Date; today: Date | null; nowMs: number | null; evs: Ev[]; small: boolean; hours: [number, number]; setDate: (d: string) => void; onSlotSelect?: EventCalendarProps["onSlotSelect"]; onEventSelect?: EventCalendarProps["onEventSelect"]; chip: (v: Ev) => ReactNode; time: (d: Date) => string; long: (d: Date) => string; locale?: string }) {
  const days = Array.from({ length: 7 }, (_, i) => plus(from, i));
  const shown = small ? [dayStart(cur)] : days;
  const [h0, h1] = hours;
  const H = 48;
  const span = h1 - h0;
  const all = (d: Date) => evs.filter((v) => (v.all || daysBetween(v.s, lastDay(v)) > 0) && onDay(v, d));
  const cols = `52px repeat(${shown.length}, minmax(0, 1fr))`;
  const slot = (d: Date, y: number) => { const m = Math.floor((y / H) * 2) * 30; const s = new Date(d); s.setHours(h0, m, 0, 0); return s; };
  return (
    <div className="lk-ecal__week">
      {small && (
        <div className="lk-ecal__strip" role="group" aria-label="Day">
          {days.map((d) => <button key={+d} type="button" className="lk-focusable" aria-pressed={sameDay(d, cur)} aria-current={today && sameDay(d, today) ? "date" : undefined} aria-label={long(d)} onClick={() => setDate(isoDay(d))}><small>{dateFormat(locale, { weekday: "narrow" }).format(d)}</small>{d.getDate()}</button>)}
        </div>
      )}
      <div className="lk-ecal__whead" style={{ gridTemplateColumns: cols }}>
        <span className="lk-ecal__allday">{shown.some((d) => all(d).length) ? "All day" : ""}</span>
        {shown.map((d) => (
          <div key={+d}>
            {!small && <span className="lk-ecal__wday" aria-current={today && sameDay(d, today) ? "date" : undefined}>{dateFormat(locale, { weekday: "short" }).format(d)} <b>{d.getDate()}</b></span>}
            {all(d).map((v) => <WeekChip key={v.e.id}>{chip(v)}</WeekChip>)}
          </div>
        ))}
      </div>
      <div className="lk-ecal__scroll" tabIndex={0} role="group" aria-label="Times">
        <div className="lk-ecal__times" style={{ gridTemplateColumns: cols, height: span * H }}>
          <div className="lk-ecal__hours" aria-hidden="true">{Array.from({ length: span }, (_, i) => i > 0 && <span key={i} style={{ top: i * H }}>{dateFormat(locale, { hour: "numeric" }).format(new Date(2026, 0, 1, h0 + i))}</span>)}</div>
          {shown.map((d) => {
            const list = lanes(evs.filter((v) => !v.all && daysBetween(v.s, lastDay(v)) === 0 && sameDay(v.s, d)));
            const isToday = today && sameDay(d, today);
            const nowY = isToday && nowMs ? (new Date(nowMs).getHours() + new Date(nowMs).getMinutes() / 60 - h0) * H : -1;
            return (
              <div key={+d} role="group" aria-label={long(d)} className="lk-ecal__day" style={{ backgroundSize: `100% ${H}px` }} onClick={(e) => { if (e.target === e.currentTarget && onSlotSelect) onSlotSelect(slot(d, e.clientY - e.currentTarget.getBoundingClientRect().top), false); }}>
                {list.map(({ v, lane, of }) => {
                  const a = Math.max(0, Math.min(span - 0.5, v.s.getHours() + v.s.getMinutes() / 60 - h0));
                  const b = Math.min(span, Math.max(a + 0.45, (v.t.getTime() - v.s.getTime()) / 3600000 + (v.s.getHours() + v.s.getMinutes() / 60 - h0)));
                  return (
                    <button key={v.e.id} type="button" className="lk-ecal__block lk-focusable" data-tone={v.e.tone ?? "blue"} data-short={b - a < 0.9 || undefined} style={{ top: a * H + 1, height: (b - a) * H - 3, insetInlineStart: `calc(${(lane / of) * 100}% + 2px)`, width: `calc(${100 / of}% - 4px)` }} onClick={() => onEventSelect?.(v.e)}>
                      <b>{v.e.title}</b> <span>{time(v.s)}<span className="lk-sr-only"> to {time(v.t)}</span></span> {v.e.location && <span>{v.e.location}</span>}
                    </button>
                  );
                })}
                {nowY >= 0 && nowY <= span * H && <span className="lk-ecal__now" style={{ top: nowY }} aria-hidden="true" />}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
/** All-day chips in the week header are ordinary Tab stops. */
function WeekChip({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { const b = ref.current?.querySelector("button"); if (b) b.tabIndex = 0; });
  return <div ref={ref}>{children}</div>;
}
