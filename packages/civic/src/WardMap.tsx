import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { animate } from "motion/react";
import { cx, useControllableState, useIsoLayoutEffect, useReducedMotion } from "@aadi-ui/react";
import { ExpandIcon, MinusIcon, PlusIcon } from "@aadi-ui/icons";
import { useCivic } from "./lang";
import type { WardArea } from "./types";
import { findWard, inShape, polygons } from "./utils";
import "./civic.css";

const W = 1000;
type XY = [number, number];
interface Drawn { ward: WardArea; d: string; rings: XY[][]; at: XY; span: number }

function areaCentre(r: XY[]): { c: XY; a: number } {
  let a = 0, x = 0, y = 0;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const p = r[j]!, q = r[i]!, f = p[0] * q[1] - q[0] * p[1]; a += f; x += (p[0] + q[0]) * f; y += (p[1] + q[1]) * f; }
  return a ? { c: [x / (3 * a), y / (3 * a)], a: Math.abs(a / 2) } : { c: r[0] ?? [0, 0], a: 0 };
}
const segDist = (p: XY, a: XY, b: XY) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); };
const edgeDist = (p: XY, rings: XY[][]) => { let m = Infinity; for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) m = Math.min(m, segDist(p, r[j]!, r[i]!)); return m; };

/** Flat projection good enough for a city or district: longitude squeezed by latitude. */
function layout(wards: WardArea[]) {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const w of wards) for (const p of polygons(w.shape)) for (const r of p) for (const [x = 0, y = 0] of r) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  if (!(x1 > x0) || !(y1 > y0)) return null;
  const sq = Math.cos((((y0 + y1) / 2) * Math.PI) / 180) || 1, pad = 12, k = (W - pad * 2) / ((x1 - x0) * sq), H = (y1 - y0) * k + pad * 2;
  const to = (lng: number, lat: number): XY => [pad + (lng - x0) * sq * k, pad + (y1 - lat) * k];
  const from = (x: number, y: number) => ({ lng: x0 + (x - pad) / (sq * k), lat: y1 - (y - pad) / k });
  const drawn: Drawn[] = wards.map((ward) => {
    const rings = polygons(ward.shape).flatMap((p) => p.map((r) => r.map(([x = 0, y = 0]) => to(x, y))));
    const d = rings.map((r) => `M${r.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("L")}Z`).join("");
    const big = polygons(ward.shape).map((p) => areaCentre((p[0] ?? []).map(([x = 0, y = 0]) => to(x, y)))).sort((a, b) => b.a - a.a)[0];
    let at: XY = big?.c ?? [0, 0];
    const g = from(...at);
    if (!inShape(ward.shape, g.lng, g.lat)) {
      // Crescent-shaped ward: the middle is outside it. Take the roomiest of a grid of points inside.
      const xs = rings.flat().map((p) => p[0]), ys = rings.flat().map((p) => p[1]), a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...ys), e = Math.max(...ys);
      let best = -1;
      for (let i = 1; i < 12; i++) for (let j = 1; j < 12; j++) { const p: XY = [a + ((b - a) * i) / 12, c + ((e - c) * j) / 12], q = from(...p); if (inShape(ward.shape, q.lng, q.lat)) { const m = edgeDist(p, rings); if (m > best) { best = m; at = p; } } }
    }
    return { ward, d, rings, at, span: Math.sqrt(big?.a ?? 0) };
  });
  return { H, to, from, drawn };
}

/** Classes by rank, so one very large value doesn't make every other ward look the same. */
export function rankSteps(values: (number | null | undefined)[], steps = 5): [number, number][] {
  const v = values.filter((x): x is number => typeof x === "number" && Number.isFinite(x)).sort((a, b) => a - b);
  const uniq = [...new Set(v)];
  if (uniq.length <= steps) return uniq.map((x) => [x, x]);
  const cuts = new Set<number>();
  for (let i = 1; i < steps; i++) cuts.add(v[Math.floor((i * v.length) / steps)]!);
  const out: [number, number][] = [];
  let cur: number[] = [];
  for (const x of uniq) { if (cuts.has(x) && cur.length) { out.push([cur[0]!, cur[cur.length - 1]!]); cur = []; } cur.push(x); }
  if (cur.length) out.push([cur[0]!, cur[cur.length - 1]!]);
  return out;
}

export interface MapPin { lng: number; lat: number }
export interface WardMapProps {
  /** Ward outlines in GeoJSON coordinates. None are included. */
  wards: WardArea[];
  /** What the map shows ("Open complaints"). Also its accessible name. */
  title: string;
  /** Hide the title when it's already on the page. */
  hideTitle?: boolean;
  /** Number per ward id. A missing or null value is shown as "No data", never as zero. */
  values?: Record<string, number | null | undefined>;
  /** Words for a value ("12 open complaints"). Default: the number. */
  formatValue?: (n: number) => string;
  /** Chosen ward id (controlled). */
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (id: string) => void;
  /** Number of colour steps, 2–5. Default 5. */
  steps?: number;
  /** A pin on the map. */
  pin?: MapPin | null;
  /** Turns the map into a place picker: called when the pin is put or moved. */
  onPinChange?: (pin: MapPin) => void;
  /** Offer the same information as a list. Default true (never in place-picker mode). */
  listView?: boolean;
  /** Start as a list or a map. Default "map". */
  defaultView?: "map" | "list";
  /** Extra content for the chosen ward. */
  renderDetail?: (ward: WardArea) => ReactNode;
  className?: string;
}

/**
 * Wards of a city or district, coloured by a number or used to place a pin.
 * Taps just outside a tiny ward still pick it, one finger scrolls the page until
 * you zoom in, and everything on the map is also in a list.
 */
export function WardMap({ wards, title, hideTitle, values, formatValue, value, defaultValue = null, onValueChange, steps = 5, pin, onPinChange, listView = true, defaultView = "map", renderDetail, className }: WardMapProps) {
  const { s, t, num } = useCivic();
  const reduced = useReducedMotion();
  const id = useId();
  const geo = useMemo(() => layout(wards), [wards]);
  const [sel, setSel] = useControllableState<string | null>(value, defaultValue, onValueChange as (v: string | null) => void, "WardMap");
  const [active, setActive] = useState<string | null>(null);
  const [focused, setFocused] = useState(false);
  const [view, setView] = useState(onPinChange ? "map" : defaultView);
  const [q, setQ] = useState("");
  const [width, setWidth] = useState(600);
  const [box, setBox] = useState({ k: 1, x: 0, y: 0 });
  const boxNow = useRef(box), anim = useRef<{ stop: () => void } | null>(null);
  const svg = useRef<SVGSVGElement>(null), press = useRef<{ x: number; y: number; bx: number; by: number; moved: boolean } | null>(null);
  boxNow.current = box;
  const H = geo?.H ?? W;
  const classes = useMemo(() => (values ? rankSteps(wards.map((w) => values[w.id]), Math.max(2, Math.min(5, steps))) : []), [values, wards, steps]);
  useIsoLayoutEffect(() => {
    const el = svg.current;
    if (!el) return;
    const ro = new ResizeObserver(() => { const w = el.getBoundingClientRect().width; if (w) setWidth(w); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [view, geo]);
  useEffect(() => () => anim.current?.stop(), []);

  const clamp = (k: number, x: number, y: number) => { const kk = Math.max(1, Math.min(8, k)); return { k: kk, x: Math.max(0, Math.min(W - W / kk, x)), y: Math.max(0, Math.min(H - H / kk, y)) }; };
  const zoom = (f: number, around?: XY) => {
    const a = boxNow.current, k = f === 0 ? 1 : Math.max(1, Math.min(8, a.k * f)), c = around ?? [a.x + W / a.k / 2, a.y + H / a.k / 2];
    const b = clamp(k, c[0] - W / k / 2, c[1] - H / k / 2);
    anim.current?.stop();
    if (reduced) return setBox(b);
    anim.current = animate(0, 1, { duration: 0.4, ease: [0.32, 0.72, 0, 1], onUpdate: (p) => setBox({ k: a.k + (b.k - a.k) * p, x: a.x + (b.x - a.x) * p, y: a.y + (b.y - a.y) * p }) });
  };
  const at = (e: { clientX: number; clientY: number }): XY => { const r = svg.current!.getBoundingClientRect(), b = boxNow.current; return [b.x + ((e.clientX - r.left) / r.width) * (W / b.k), b.y + ((e.clientY - r.top) / r.height) * (H / b.k)]; };
  const unit = W / box.k / width; // map units per screen pixel
  const near = (p: XY): string | null => {
    if (!geo) return null;
    const g = geo.from(...p), hit = findWard(wards, g.lng, g.lat);
    if (hit) return hit.id;
    let best: string | null = null, m = 22 * unit;
    for (const d of geo.drawn) { const x = edgeDist(p, d.rings); if (x < m) { m = x; best = d.ward.id; } }
    return best;
  };
  const say = (wid: string) => { const n = values?.[wid]; return typeof n === "number" && Number.isFinite(n) ? (formatValue ? formatValue(n) : num(n)) : s("noData"); };
  const label = (w: WardArea) => `${w.number !== undefined ? `${s("ward", { n: typeof w.number === "number" ? num(w.number) : w.number })}, ` : ""}${t(w.name)}`;
  const step = (wid: string) => { const n = values?.[wid]; if (typeof n !== "number" || !Number.isFinite(n)) return -1; const i = classes.findIndex(([a, b]) => n >= a && n <= b); return classes.length < 2 ? 2 : Math.round((i / (classes.length - 1)) * 4); };
  const moveView = (p: XY) => { const b = boxNow.current, w = W / b.k, h = H / b.k; if (p[0] < b.x || p[0] > b.x + w || p[1] < b.y || p[1] > b.y + h) setBox(clamp(b.k, p[0] - w / 2, p[1] - h / 2)); };

  const down = (e: PointerEvent) => { if (e.button) return; press.current = { x: e.clientX, y: e.clientY, bx: boxNow.current.x, by: boxNow.current.y, moved: false }; };
  const move = (e: PointerEvent) => {
    const p = press.current;
    if (!p) { if (e.pointerType === "mouse" && !onPinChange) setActive(near(at(e))); return; }
    if (!p.moved && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 6) { p.moved = true; if (boxNow.current.k > 1) { anim.current?.stop(); svg.current?.setPointerCapture(e.pointerId); } }
    if (p.moved && boxNow.current.k > 1) setBox(clamp(boxNow.current.k, p.bx - (e.clientX - p.x) * unit, p.by - (e.clientY - p.y) * unit));
  };
  const up = (e: PointerEvent) => {
    const p = press.current; press.current = null;
    if (!p || p.moved || !geo) return;
    const c = at(e);
    if (onPinChange) return onPinChange(geo.from(...c));
    const hit = near(c);
    if (hit) { setActive(hit); setSel(hit); }
  };
  const key = (e: KeyboardEvent) => {
    if (!geo || e.ctrlKey || e.metaKey || e.altKey) return;
    const dir: XY | undefined = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, XY>)[e.key];
    if (e.key === "+" || e.key === "=") { e.preventDefault(); return zoom(1.8, onPinChange && pin ? geo.to(pin.lng, pin.lat) : undefined); }
    if (e.key === "-") { e.preventDefault(); return zoom(1 / 1.8); }
    if (onPinChange) {
      if (!dir && e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      const c: XY = pin ? geo.to(pin.lng, pin.lat) : [box.x + W / box.k / 2, box.y + H / box.k / 2];
      const n = (e.shiftKey ? 40 : 8) * unit;
      const p: XY = dir && pin ? [Math.max(0, Math.min(W, c[0] + dir[0] * n)), Math.max(0, Math.min(H, c[1] + dir[1] * n))] : c;
      moveView(p);
      return onPinChange(geo.from(...p));
    }
    const cur = geo.drawn.find((d) => d.ward.id === (active ?? sel)) ?? geo.drawn[0];
    if (!cur) return;
    let to: Drawn | undefined;
    if (dir) {
      let m = Infinity;
      for (const d of geo.drawn) {
        const dx = d.at[0] - cur.at[0], dy = d.at[1] - cur.at[1], along = dx * dir[0] + dy * dir[1], off = Math.abs(dx * dir[1]) + Math.abs(dy * dir[0]);
        if (d !== cur && along > 1 && along + off * 2.2 < m && off < along * 2.5) { m = along + off * 2.2; to = d; }
      }
      to ??= cur;
    } else if (e.key === "Home") to = geo.drawn[0];
    else if (e.key === "End") to = geo.drawn[geo.drawn.length - 1];
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); return setSel(cur.ward.id); }
    if (to) { e.preventDefault(); setActive(to.ward.id); moveView(to.at); }
  };

  const shownId = active ?? sel, shown = wards.find((w) => w.id === shownId), chosen = wards.find((w) => w.id === sel);
  const canList = listView && !onPinChange;
  const search = q.trim().toLocaleLowerCase();
  const rows = useMemo(() => {
    const r = wards.filter((w) => !search || `${w.number ?? ""} ${typeof w.name === "string" ? w.name : Object.values(w.name).join(" ")}`.toLocaleLowerCase().includes(search));
    return values ? [...r].sort((a, b) => (values[b.id] ?? -Infinity) - (values[a.id] ?? -Infinity)) : r;
  }, [wards, values, search]);
  const most = Math.max(0, ...wards.map((w) => values?.[w.id] ?? 0));
  const outline = geo?.drawn.find((d) => d.ward.id === sel), ring = geo?.drawn.find((d) => d.ward.id === (active ?? sel));
  const pp = pin && geo && Number.isFinite(pin.lng) && Number.isFinite(pin.lat) ? geo.to(pin.lng, pin.lat) : null;

  return (
    <section className={cx("lkv-map", className)} aria-label={hideTitle ? title : undefined} aria-labelledby={hideTitle ? undefined : `${id}-t`}>
      {(!hideTitle || canList) && (
        <div className="lkv-map__top">
          {!hideTitle && <h3 id={`${id}-t`}>{title}</h3>}
          {canList && (
            <div className="lkv-lang" role="group" aria-label={title}>
              {(["map", "list"] as const).map((v) => <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)}>{s(v)}</button>)}
            </div>
          )}
        </div>
      )}
      {view === "list" && canList ? (
        <div className="lkv-map__list">
          <input type="search" className="lkv-input" aria-label={s("searchWard")} placeholder={s("searchWard")} value={q} onChange={(e) => setQ(e.target.value)} />
          <ul>
            {rows.map((w) => (
              <li key={w.id}><button type="button" aria-pressed={w.id === sel} onClick={() => setSel(w.id)}>
                <span>{label(w)}</span>{values && <b>{say(w.id)}</b>}
                {values && <i aria-hidden="true" style={{ transform: `scaleX(${most > 0 ? Math.max(0, values[w.id] ?? 0) / most : 0})` }} />}
              </button></li>
            ))}
          </ul>
          <p role="status" className="lkv-hint">{rows.length ? "" : s("noWard")}</p>
        </div>
      ) : geo ? (
        <>
          <div className="lkv-map__stage" data-zoomed={box.k > 1.01 || undefined} data-pin={onPinChange ? "" : undefined}>
            <div className="lkv-map__key" tabIndex={0} {...(onPinChange ? { role: "application", "aria-label": `${title}. ${s("movePin")}` } : { role: "listbox", "aria-label": title, "aria-describedby": `${id}-h`, "aria-activedescendant": focused && ring ? `${id}-${ring.ward.id}` : undefined })}
              onKeyDown={key} onFocus={() => { setFocused(true); if (!onPinChange && !active && !sel) setActive(geo.drawn[0]!.ward.id); }} onBlur={() => { setFocused(false); setActive(null); }}>
              <svg ref={svg} viewBox={`${box.x} ${box.y} ${W / box.k} ${H / box.k}`} style={{ aspectRatio: `${W} / ${H}` }} role="presentation"
                onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => (press.current = null)} onPointerLeave={() => !press.current && !focused && setActive(null)}>
                <defs><pattern id={`${id}-x`} width={8 * unit} height={8 * unit} patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect className="lkv-map__none" width={8 * unit} height={8 * unit} /><rect className="lkv-map__hatch" width={1.6 * unit} height={8 * unit} /></pattern></defs>
                {geo.drawn.map((d) => {
                  const c = values ? step(d.ward.id) : -2;
                  return <path key={d.ward.id} id={`${id}-${d.ward.id}`} d={d.d} fillRule="evenodd" data-step={c} fill={c === -1 ? `url(#${id}-x)` : undefined} strokeWidth={1.4 * unit} {...(onPinChange ? null : { role: "option", "aria-selected": d.ward.id === sel, "aria-label": `${label(d.ward)}${values ? `: ${say(d.ward.id)}` : ""}` })} />;
                })}
                <g aria-hidden="true">
                  {geo.drawn.map((d) => d.ward.number !== undefined && d.span / unit > 30 && <text key={d.ward.id} x={d.at[0]} y={d.at[1]} fontSize={12 * unit} dy="0.35em" data-step={values ? step(d.ward.id) : -2}>{typeof d.ward.number === "number" ? num(d.ward.number) : d.ward.number}</text>)}
                  {outline && !onPinChange && <path className="lkv-map__sel" d={outline.d} strokeWidth={3 * unit} />}
                  {ring && ring !== outline && !onPinChange && <path className="lkv-map__ring" d={ring.d} strokeWidth={2.4 * unit} />}
                  {pp && <g className="lkv-map__pin" transform={`translate(${pp[0]} ${pp[1]}) scale(${unit})`}><ellipse cy="1" rx="7" ry="2.6" /><path d="M0 0C-3-7-12-13-12-22a12 12 0 0 1 24 0C12-13 3-7 0 0Z" /><circle cy="-22" r="4.6" /></g>}
                </g>
              </svg>
            </div>
            <div className="lkv-map__zoom">
              <button type="button" aria-label={s("zoomIn")} disabled={box.k >= 7.9} onClick={() => zoom(1.8, pp ?? outline?.at)}><PlusIcon size={18} /></button>
              <button type="button" aria-label={s("zoomOut")} disabled={box.k <= 1.01} onClick={() => zoom(1 / 1.8)}><MinusIcon size={18} /></button>
              {box.k > 1.01 && <button type="button" aria-label={s("zoomReset")} onClick={() => zoom(0)}><ExpandIcon size={16} /></button>}
            </div>
          </div>
          {!onPinChange && <p id={`${id}-h`} className="lk-sr-only">{s("mapHelp")}</p>}
          {!onPinChange && <p className="lkv-map__read" aria-hidden="true">{shown ? <><span>{label(shown)}</span>{values && <b>{say(shown.id)}</b>}</> : <span>{s("pickWard")}</span>}</p>}
          {values && !onPinChange && (
            <ul className="lkv-map__legend">
              {classes.map(([a, b], i) => <li key={i}><i data-step={classes.length < 2 ? 2 : Math.round((i / (classes.length - 1)) * 4)} />{a === b ? num(a) : <><span aria-hidden="true">{num(a)}–{num(b)}</span><span className="lk-sr-only">{s("from", { a: num(a), b: num(b) })}</span></>}</li>)}
              {wards.some((w) => step(w.id) === -1) && <li><i data-step="-1" />{s("noData")}</li>}
            </ul>
          )}
        </>
      ) : <p className="lkv-hint">{s("noData")}</p>}
      {chosen && renderDetail && !onPinChange && <div className="lkv-map__detail" aria-live="polite">{renderDetail(chosen)}</div>}
    </section>
  );
}
