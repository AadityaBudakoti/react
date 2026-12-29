import { useEffect, useId, useMemo, useRef, useState, type FormEvent, type KeyboardEvent, type PointerEvent } from "react";
import { cx, useIsoLayoutEffect } from "@aadi-ui/react";
import { CheckIcon, WarningIcon } from "@aadi-ui/icons";
import { useHealth, type HealthText } from "./lang";
import { VITALS, checkSlip, readNumber, toMs, type HealthDate, type VitalKind } from "./rules";
import "./health.css";

export interface Reading {
  at: HealthDate;
  /** Upper number for blood pressure. In the kind's main unit (mg/dL, °F, kg). */
  value: number;
  /** Lower number for blood pressure. */
  value2?: number;
  /** For blood sugar. */
  when?: "fasting" | "afterFood" | "random";
}
export interface ReadingEntryProps {
  kind: VitalKind;
  /** Saves the reading, always in the main unit, with what was typed alongside. Throw to say it wasn't saved. */
  onSave: (reading: Reading & { typed: { value: string; value2?: string; unit: string } }) => void | Promise<void>;
  /** Unit shown first. Default the kind's main one. */
  defaultUnit?: string;
  /** Something your doctors want said for certain readings. The pack has no opinions of its own. */
  advise?: (reading: Reading) => { text: HealthText; tone?: "orange" | "red" } | null;
  /** Current time in ms, for tests and previews. */
  now?: number;
  className?: string;
}
/** Types in a reading and catches slips: a digit too many, the numbers swapped, or the wrong unit. It checks typing, not health. */
export function ReadingEntry({ kind, onSave, defaultUnit, advise, now, className }: ReadingEntryProps) {
  const { s, t, timeZone } = useHealth(), id = useId(), def = VITALS[kind];
  const [unit, setUnit] = useState(defaultUnit && def.units.some((u) => u.unit === defaultUnit) ? defaultUnit : def.units[0]!.unit);
  const [a, setA] = useState(""), [b, setB] = useState(""), [when, setWhen] = useState<Reading["when"]>("fasting"), [time, setTime] = useState("");
  const [err, setErr] = useState(""), [ask, setAsk] = useState<ReturnType<typeof checkSlip> | null>(null), [state, setState] = useState<"idle" | "busy" | "saved" | "fail">("idle"), [said, setSaid] = useState<{ text: HealthText; tone?: string } | null>(null);
  const first = useRef<HTMLInputElement>(null), lock = useRef(false), bp = kind === "bp";
  const touch = () => { setErr(""); setAsk(null); if (state !== "busy") setState("idle"); setSaid(null); };
  // "2026-12-29T08:00" as typed is wall-clock time in the pack's zone.
  const instant = (v: string) => { const guess = Date.parse(`${v}:00Z`), p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone, year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(guess).map((x) => [x.type, +x.value])) as Record<string, number>; return guess - (Date.UTC(p.year!, p.month! - 1, p.day!, p.hour!, p.minute!) - guess); };
  const go = async (sure = false) => {
    if (lock.current) return;
    const x = readNumber(a), y = readNumber(b);
    if (!a.trim() || (bp && !b.trim())) { setErr(s("needValue")); (a.trim() ? document.getElementById(`${id}-b`) : first.current)?.focus(); return; }
    if (Number.isNaN(x) || (bp && Number.isNaN(y))) { setErr(s("notNumber")); (Number.isNaN(x) ? first.current : document.getElementById(`${id}-b`))?.focus(); return; }
    const at = time ? instant(time) : now ?? Date.now();
    if (at > (now ?? Date.now()) + 6e4) { setErr(s("future")); document.getElementById(`${id}-t`)?.focus(); return; }
    const slip = checkSlip(kind, x, unit, bp ? y : undefined);
    if (slip.kind !== "ok" && !sure) return setAsk(slip);
    const u = def.units.find((v) => v.unit === unit)!, r: Reading = { at, value: +u.toMain(x).toFixed(2), ...(bp ? { value2: y } : null), ...(kind === "glucose" ? { when } : null) };
    lock.current = true; setAsk(null); setState("busy");
    try { await onSave({ ...r, typed: { value: a.trim(), ...(bp ? { value2: b.trim() } : null), unit } }); setState("saved"); setSaid(advise?.(r) ?? null); setA(""); setB(""); setTime(""); } catch { setState("fail"); }
    lock.current = false;
  };
  const box = (key: "a" | "b", v: string, set: (x: string) => void, label: string) => <div><label htmlFor={`${id}-${key}`}>{label}</label><input ref={key === "a" ? first : undefined} id={`${id}-${key}`} inputMode="decimal" autoComplete="off" value={v} aria-invalid={(!!err && err !== s("future") && Number.isNaN(readNumber(v))) || undefined} aria-describedby={`${id}-e`} onChange={(e) => { set(e.target.value.slice(0, 7)); touch(); }} /></div>;
  const shown = bp ? `${a.trim()}/${b.trim()} ${unit}` : `${a.trim()} ${unit}`;
  return (
    <form className={cx("lkh-card lkh-entry", className)} noValidate aria-labelledby={`${id}-h`} onSubmit={(e: FormEvent) => { e.preventDefault(); void go(); }}>
      <h3 id={`${id}-h`}>{s(kind)}</h3>
      <div className="lkh-entry__row">{box("a", a, setA, bp ? s("upper") : s("reading"))}{bp && <><span aria-hidden="true">/</span>{box("b", b, setB, s("lower"))}</>}
        {def.units.length > 1 ? <div className="lkh-seg" role="group" aria-label={s("unit")}>{def.units.map((u) => <button key={u.unit} type="button" aria-pressed={u.unit === unit} onClick={() => { setUnit(u.unit); touch(); }}>{u.unit}</button>)}</div> : <span className="lkh-entry__unit">{unit}</span>}</div>
      {kind === "glucose" && <div className="lkh-seg" role="group" aria-label={s("when")}>{(["fasting", "afterFood", "random"] as const).map((w) => <button key={w} type="button" aria-pressed={when === w} onClick={() => setWhen(w)}>{s(w)}</button>)}</div>}
      <div className="lkh-entry__time"><label htmlFor={`${id}-t`}>{s("when")}</label><input id={`${id}-t`} type="datetime-local" value={time} aria-describedby={`${id}-e`} onChange={(e) => { setTime(e.target.value); touch(); }} />{!time && <span className="lkh-small">{s("now")}</span>}</div>
      <p role="alert" id={`${id}-e`} className="lkh-error">{err || (state === "fail" ? s("tryAgain") : "")}</p>
      <div role="alert">{ask && ask.kind !== "ok" && <div className="lkh-note lkh-ask2" data-tone="orange"><WarningIcon size={18} /><div><b>{s("checkIt")}</b><p>{ask.kind === "swapped" ? s("swapped") : ask.other ? s("otherUnit", { value: `${a.trim()} ${ask.other.unit}` }) : s("unlikely", { value: shown })}</p><div>{ask.kind === "swapped" ? <button type="button" className="lkh-btn" onClick={() => { setA(b); setB(a); touch(); }}>{s("swapThem")}</button> : ask.other && <button type="button" className="lkh-btn" onClick={() => { setUnit((ask as { other: { unit: string } }).other.unit); touch(); }}>{ask.other.unit}</button>}<button type="button" className="lkh-btn" data-look="plain" onClick={() => go(true)}>{s("yesRight")}</button></div></div></div>}</div>
      <button type="submit" className="lkh-btn" data-look="filled" aria-disabled={state === "busy" || undefined}>{s(state === "busy" ? "saving" : "save")}</button>
      <div role="status">{state === "saved" && <p className="lkh-saved"><CheckIcon size={16} weight="bold" />{s("saved")}</p>}{said && <p className="lkh-note" data-tone={said.tone ?? "orange"}>{t(said.text)}</p>}</div>
    </form>
  );
}

export interface ReadingTrendProps {
  kind: VitalKind;
  readings: Reading[];
  /** Unit to show in. Default the main one. */
  unit?: string;
  /** What this person's doctor asked for, in the main unit. Without it, nothing is called high or low. */
  target?: { low?: number; high?: number; /** For the lower blood pressure number. */ low2?: number; high2?: number; by?: string };
  title?: string;
  /** Height of the chart in px. Default 200. */
  height?: number;
  className?: string;
}
/** Readings over time, spaced by their real dates, with the doctor's target if there is one. Long gaps stay gaps. */
export function ReadingTrend({ kind, readings, unit, target, title, height = 200, className }: ReadingTrendProps) {
  const { s, date, num } = useHealth(), id = useId(), box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(520), [sel, setSel] = useState<number | null>(null), [table, setTable] = useState(false);
  const u = VITALS[kind].units.find((x) => x.unit === unit) ?? VITALS[kind].units[0]!;
  const pts = useMemo(() => readings.map((r) => ({ ...r, ms: toMs(r.at) })).filter((r): r is typeof r & { ms: number } => r.ms !== null && Number.isFinite(r.value)).sort((a, b) => a.ms - b.ms), [readings]);
  useIsoLayoutEffect(() => { const el = box.current; if (!el) return; const m = () => el.clientWidth && setW(el.clientWidth); m(); const ro = new ResizeObserver(m); ro.observe(el); return () => ro.disconnect(); }, [table]);
  useEffect(() => { setSel(null); }, [readings]);
  const show = (n: number) => num(u.fromMain(n), u.digits), text = (r: Reading) => `${show(r.value)}${r.value2 !== undefined ? `/${show(r.value2)}` : ""}`;
  const at = sel ?? pts.length - 1, cur = pts[at];
  const vals = pts.flatMap((p) => [p.value, ...(p.value2 !== undefined ? [p.value2] : [])]).concat(target?.low ?? [], target?.high ?? [], (kind === "bp" && target?.low2) || [], (kind === "bp" && target?.high2) || []);
  const lo = Math.min(...vals), hi = Math.max(...vals), pad = Math.max((hi - lo) * 0.18, Math.abs(hi) * 0.02, 0.5), y0 = lo - pad, y1 = hi + pad, L = 44, R = 14, T = 12, B = 26;
  const t0 = pts[0]?.ms ?? 0, t1 = pts[pts.length - 1]?.ms ?? 1, X = (m: number) => (t1 > t0 ? L + 8 + ((m - t0) / (t1 - t0)) * (w - L - R - 16) : (L + w - R) / 2), Y = (v: number) => T + (1 - (v - y0) / (y1 - y0)) * (height - T - B);
  const gaps = pts.slice(1).map((p, i) => p.ms - pts[i]!.ms).sort((a, b) => a - b), wide = (gaps[Math.floor(gaps.length / 2)] ?? Infinity) * 4;
  const line = (k: "value" | "value2") => { let d = "", last = -Infinity; for (const p of pts) { const v = p[k]; if (v === undefined) { last = -Infinity; continue; } d += `${last === -Infinity || p.ms - last > wide ? "M" : "L"}${X(p.ms).toFixed(1)} ${Y(v).toFixed(1)}`; last = p.ms; } return d; };
  const step = (() => { const raw = (u.fromMain(y1) - u.fromMain(y0)) / 3, m = 10 ** Math.floor(Math.log10(raw || 1)); return [1, 2, 2.5, 5, 10].map((k) => k * m).find((k) => k >= raw) ?? raw; })();
  const ticks: number[] = []; for (let v = Math.ceil(u.fromMain(y0) / step) * step; v <= u.fromMain(y1) + 1e-9 && ticks.length < 8; v += step) ticks.push(+v.toFixed(4));
  const key = (e: KeyboardEvent) => { const n = e.key === "ArrowLeft" ? at - 1 : e.key === "ArrowRight" ? at + 1 : e.key === "Home" ? 0 : e.key === "End" ? pts.length - 1 : null; if (n === null) return; e.preventDefault(); setSel(Math.max(0, Math.min(pts.length - 1, n))); };
  const over = (e: PointerEvent) => { const r = box.current!.getBoundingClientRect(), x = e.clientX - r.left; let b = 0; pts.forEach((p, i) => { if (Math.abs(X(p.ms) - x) < Math.abs(X(pts[b]!.ms) - x)) b = i; }); setSel(b); };
  // Each blood pressure number has its own target: one band over both would make a high lower number look fine.
  const bands = [{ low: target?.low, high: target?.high, second: false }, ...(kind === "bp" ? [{ low: target?.low2, high: target?.high2, second: true }] : [])].filter((x) => x.low !== undefined || x.high !== undefined);
  const say = (x: (typeof bands)[number]) => (x.low !== undefined && x.high !== undefined ? s("target", { low: show(x.low), high: show(x.high) }) : x.high !== undefined ? s("targetMax", { high: show(x.high) }) : s("targetMin", { low: show(x.low!) }));
  const goal = bands.map((x) => `${kind === "bp" ? `${s(x.second ? "lower" : "upper")}: ` : ""}${say(x)}`).join(", ") + (bands.length ? ` ${u.unit}` : "");
  return (
    <section className={cx("lkh-card lkh-trend", className)} aria-labelledby={id}>
      <header><h3 id={id}>{title ?? s(kind)}</h3>{pts.length > 1 && <button type="button" className="lkh-btn" data-look="plain" aria-pressed={table} onClick={() => setTable(!table)}>{s(table ? "asChart" : "asTable")}</button>}</header>
      {!cur ? <p className="lkh-quiet">{s("noReadings")}</p> : <>
        <p className="lkh-trend__now" aria-live="polite"><b>{text(cur)}</b> <span>{u.unit}</span><small>{[date(cur.at, "both"), cur.when && s(cur.when), at === pts.length - 1 && s("latest")].filter(Boolean).join(" · ")}</small></p>
        {table ? <div className="lkh-trend__table" role="group" tabIndex={0} aria-labelledby={id}><table><thead><tr><th scope="col">{s("date")}</th><th scope="col">{s("reading")} ({u.unit})</th></tr></thead><tbody>{[...pts].reverse().map((p, i) => <tr key={i}><th scope="row">{date(p.at, "both")}{p.when && <small>{s(p.when)}</small>}</th><td>{text(p)}</td></tr>)}</tbody></table></div>
          : pts.length === 1 ? <p className="lkh-small">{s("oneReading")}</p>
          : <div ref={box} className="lkh-trend__chart" role="slider" tabIndex={0} aria-label={title ?? s(kind)} aria-describedby={`${id}-k`} aria-valuemin={1} aria-valuemax={pts.length} aria-valuenow={at + 1} aria-valuetext={`${date(cur.at, "both")}: ${text(cur)} ${u.unit}`} onKeyDown={key} onPointerDown={over} onPointerMove={(e) => (e.pointerType === "mouse" || e.buttons) && over(e)} onPointerLeave={(e) => e.pointerType === "mouse" && setSel(null)}>
            <svg width={w} height={height} viewBox={`0 0 ${w} ${height}`} aria-hidden="true">
              {bands.map((x, i) => (x.low !== undefined && x.high !== undefined ? <rect key={i} className="lkh-trend__goal" x={L} width={Math.max(0, w - L - R)} y={Y(x.high)} height={Math.max(1, Y(x.low) - Y(x.high))} /> : <line key={i} className="lkh-trend__limit" x1={L} x2={w - R} y1={Y((x.high ?? x.low)!)} y2={Y((x.high ?? x.low)!)} />))}
              {ticks.map((v) => <g key={v}><line x1={L} x2={w - R} y1={Y(u.toMain(v))} y2={Y(u.toMain(v))} /><text x={L - 8} y={Y(u.toMain(v)) + 4} textAnchor="end">{num(v, 1)}</text></g>)}
              <text x={L} y={height - 6}>{date(pts[0]!.at, "short")}</text><text x={w - R} y={height - 6} textAnchor="end">{date(pts[pts.length - 1]!.at, "short")}</text>
              <path d={line("value")} />{kind === "bp" && <path d={line("value2")} data-second="" />}
              <line className="lkh-trend__at" x1={X(cur.ms)} x2={X(cur.ms)} y1={T} y2={height - B} />
              {pts.map((p, i) => <g key={i} data-on={i === at || undefined}><circle cx={X(p.ms)} cy={Y(p.value)} r={i === at ? 5.5 : 3.5} />{p.value2 !== undefined && <circle data-second="" cx={X(p.ms)} cy={Y(p.value2)} r={i === at ? 5.5 : 3.5} />}</g>)}
            </svg></div>}
        <p id={`${id}-k`} className="lk-sr-only">{s("trendHelp")}</p>
        {goal && <p className="lkh-small"><i className="lkh-trend__swatch" data-line={bands.every((x) => x.low === undefined || x.high === undefined) || undefined} aria-hidden="true" />{goal}{target!.by && ` · ${s("targetBy", { name: target!.by })}`}</p>}
      </>}
    </section>
  );
}
