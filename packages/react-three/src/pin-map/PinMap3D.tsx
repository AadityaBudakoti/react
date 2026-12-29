import { Suspense, lazy, useCallback, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cx, useControllableState, useIsoLayoutEffect, useReducedMotion, useWebGL } from "@aadi-ui/react";
import { useCssVar, useLatest, useVisible } from "../utils";
import { BASE, flatten, heightFor, inside, pick, project, type AreaShape, type View, type XY } from "./pmap-geo";
import "../globe/globe.css";
import "./pmap.css";

const Scene = lazy(() => import("./pmap-scene"));

export interface MapArea {
  /** Stable id. */
  id: string;
  name: string;
  /** Outline in GeoJSON coordinates. */
  shape: AreaShape;
}
export interface MapPin3D {
  /** Stable id. */
  id: string;
  /** Name, shown on hover and focus. */
  name: string;
  lng: number;
  lat: number;
}
/** Shared state between the shell and its scene. Heights ease towards `to`. */
export interface PinMapBus { view: View; want: { yaw: number; pitch: number }; heights: number[]; to: number[]; invalidate: (() => void) | null }

export interface PinMap3DProps {
  /** Areas (wards, districts) in GeoJSON coordinates. None are included. */
  areas: MapArea[];
  /** Pins on top. Ones with impossible coordinates are left out. */
  pins?: MapPin3D[];
  /** Number per area id: higher stands taller and darker. Missing or null is grey and flat, "No data". */
  values?: Record<string, number | null | undefined>;
  /** What it shows ("Open complaints"). Also its accessible name. */
  label: string;
  /** Words for a value. Default: the number. */
  formatValue?: (n: number) => string;
  /** Chosen area id (controlled). */
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (id: string) => void;
  /** Called when a pin is pressed. */
  onPinSelect?: (pin: MapPin3D) => void;
  /** Extra content for the chosen area. */
  renderDetail?: (area: MapArea) => ReactNode;
  /** Colour. Default "blue". */
  tone?: "blue" | "green" | "orange" | "red" | "purple";
  /** Widest it gets, in px. Default 640. */
  size?: number;
  /** Words, to translate them. */
  labels?: Partial<typeof TEXT>;
  className?: string;
}
const TEXT = { noData: "No data", hint: "Choose an area", left: "Turn left", right: "Turn right", keys: "Arrow keys move between areas. Enter chooses one.", pins: "Pins" };
const START = { yaw: -0.42, pitch: 0.86 };
const mix = (a: string, b: string, t: number) => `color-mix(in srgb, ${a} ${Math.round((1 - t) * 100)}%, ${b})`;

/**
 * Areas raised by their value, with pins on top. Drag or use the buttons to turn
 * it. Every area is an option in a list box and every pin a button, placed with
 * the same maths the scene uses. Without WebGL it's drawn as SVG.
 */
export function PinMap3D({ areas, pins = [], values, label, formatValue, value, defaultValue = null, onValueChange, onPinSelect, renderDetail, tone = "blue", size = 640, labels, className }: PinMap3DProps) {
  const T = { ...TEXT, ...labels }, id = useId();
  const webgl = useWebGL(), reduced = useReducedMotion();
  const root = useRef<HTMLDivElement>(null), stage = useRef<HTMLDivElement>(null);
  const visible = useVisible(root);
  const [px, setPx] = useState(0), [lost, setLost] = useState(false), [ready, setReady] = useState(false), [focused, setFocused] = useState(false);
  const [sel, setSel] = useControllableState<string | null>(value, defaultValue, onValueChange as (v: string | null) => void, "PinMap3D");
  const [active, setActive] = useState<string | null>(null);
  const geo = useMemo(() => flatten(areas.map((a) => a.shape)), [areas]);
  const known = (n: number | null | undefined): n is number => typeof n === "number" && Number.isFinite(n);
  const nums = areas.map((a) => values?.[a.id]), max = Math.max(0, ...nums.filter(known));
  const target = areas.map((a, i) => heightFor(nums[i], max) + (a.id === (active ?? sel) ? 0.022 : 0));
  const bus = useRef<PinMapBus>({ view: { ...START, zoom: 1 }, want: { ...START }, heights: areas.map(() => BASE), to: target, invalidate: null });
  const low = useCssVar(root, "--_low", "#d5e6fa"), high = useCssVar(root, "--_high", "#0b4a94"), none = useCssVar(root, "--_none", "#d2d2d7"), pinCol = useCssVar(root, "--_pin", "#e0281f");
  // Square root spreads the low end, so one very high area doesn't leave the rest the same pale shade.
  const shade = nums.map((n) => (!values ? 0.35 : known(n) ? (max > 0 ? Math.sqrt(Math.max(0, n) / max) : 0) : -1));
  const use3d = webgl && !lost && !!geo, on3d = use3d && ready;
  const zoom = px * 0.98;
  const okPins = useMemo(() => (geo ? pins.flatMap((p) => { if (!Number.isFinite(p.lng) || !Number.isFinite(p.lat) || Math.abs(p.lat) > 90) return []; const at = geo.to(p.lng, p.lat); return Math.hypot(...at) > 0.75 ? [] : [{ ...p, at, area: geo.areas.findIndex((a) => inside(a.polys, at)) }]; }) : []), [pins, geo]);
  const live = useLatest({ zoom, reduced, geo, okPins, on3d, areas });
  bus.current.to = target;
  if (bus.current.heights.length !== areas.length) bus.current.heights = target.slice();

  useIsoLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const m = () => setPx(el.clientWidth);
    m();
    const ro = new ResizeObserver(m);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const apply = useCallback(() => {
    const b = bus.current, L = live.current, el = stage.current;
    if (!el || !L.geo) return;
    b.view.zoom = L.zoom;
    const place = (n: HTMLElement, x: number, y: number, z: number) => { const p = project(x, y, z, b.view); n.style.transform = `translate(${p[0].toFixed(1)}px, ${p[1].toFixed(1)}px)`; };
    el.querySelectorAll<HTMLElement>("[data-pin]").forEach((n) => { const p = L.okPins.find((q) => q.id === n.dataset.pin); if (p) place(n, p.at[0], p.at[1], p.area < 0 ? 0 : b.heights[p.area]!); });
    const tip = el.querySelector<HTMLElement>("[data-tip]");
    if (tip) { const i = L.areas.findIndex((a) => a.id === tip.dataset.tip); if (i >= 0) place(tip, ...L.geo.areas[i]!.mid, b.heights[i]!); }
    const pt = (p: XY, z: number) => { const q = project(p[0], p[1], z, b.view); return `${q[0].toFixed(1)} ${q[1].toFixed(1)}`; };
    // The chosen area's outline is a normal stroke on top in both versions: WebGL lines are only ever one pixel wide.
    const edge = el.querySelector<SVGPathElement>("[data-sel]"), si = edge ? L.areas.findIndex((a) => a.id === edge.dataset.sel) : -1;
    if (edge && si >= 0) edge.setAttribute("d", L.geo.areas[si]!.polys.flatMap((p) => p.map((r) => `M${r.map((q) => pt(q, b.heights[si]!)).join("L")}Z`)).join(""));
    if (!L.on3d) {
      // Every wall runs the same way round, so overlapping ones add up instead of cancelling out.
      const wall = (a: string, b2: string, c: string, d: string) => (parseFloat(a) < parseFloat(b2) ? `M${a}L${b2}L${c}L${d}Z` : `M${b2}L${a}L${d}L${c}Z`);
      const gs = [...el.querySelectorAll<SVGGElement>("g[data-area]")];
      gs.forEach((g) => {
        const i = Number(g.dataset.area), a = L.geo!.areas[i]!, h = b.heights[i]!, d = (z: number) => a.polys.map((p) => p.map((r) => `M${r.map((q) => pt(q, z)).join("L")}Z`).join("")).join("");
        const walls = a.polys.flatMap((p) => p.flatMap((r) => r.map((q, k) => { const n = r[(k + 1) % r.length]!; return pt(q, 0).split(" ")[0]! === pt(n, 0).split(" ")[0]! ? "" : wall(pt(q, 0), pt(n, 0), pt(n, h), pt(q, h)); }))).join("");
        g.children[0]!.setAttribute("d", walls); g.children[1]!.setAttribute("d", d(h));
      });
      // Painter's order: far areas first.
      const far = (g: SVGGElement) => project(...L.geo!.areas[Number(g.dataset.area)]!.mid, 0, b.view)[2], order = [...gs].sort((m, n) => far(m) - far(n));
      if (order.some((g, i) => g !== gs[i])) order.forEach((g) => g.parentNode!.appendChild(g));
    }
    b.invalidate?.();
  }, [live]);

  const raf = useRef(0), drag = useRef<{ x: number; y: number; sx: number; sy: number; on: boolean; touch: boolean } | null>(null);
  const kick = useCallback(() => {
    if (raf.current) return;
    let last = performance.now();
    const tick = (now: number) => {
      const b = bus.current, k = live.current.reduced ? 1 : 1 - Math.exp(-Math.min(0.05, (now - last) / 1000) * 9);
      last = now;
      let left = Math.abs(b.want.yaw - b.view.yaw) + Math.abs(b.want.pitch - b.view.pitch);
      b.view.yaw += (b.want.yaw - b.view.yaw) * k; b.view.pitch += (b.want.pitch - b.view.pitch) * k;
      b.heights.forEach((h, i) => { const d = (b.to[i] ?? BASE) - h; left += Math.abs(d); b.heights[i] = h + d * k; });
      apply();
      raf.current = left > 0.0008 ? requestAnimationFrame(tick) : 0;
    };
    raf.current = requestAnimationFrame(tick);
  }, [apply, live]);
  const goal = target.map((h) => h.toFixed(4)).join();
  useEffect(() => { if (visible) kick(); else { cancelAnimationFrame(raf.current); raf.current = 0; } }, [visible, goal, kick]);
  useEffect(() => () => { cancelAnimationFrame(raf.current); raf.current = 0; }, []);
  useIsoLayoutEffect(apply, [apply, zoom, geo, okPins, on3d, active, sel]);

  const turnBy = (d: number) => { bus.current.want.yaw += d; kick(); };
  const at = (e: PointerEvent) => { const r = stage.current!.getBoundingClientRect(); if (!geo) return -1; return pick(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2 - r.height * 0.04, geo.areas, bus.current.heights, bus.current.view); };
  const onPin = (e: PointerEvent) => !!(e.target as Element).closest("[data-pin]");
  const down = (e: PointerEvent) => { if (!e.button && !onPin(e)) drag.current = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, on: false, touch: e.pointerType === "touch" }; };
  const move = (e: PointerEvent) => {
    const d = drag.current;
    if (!d) { if (e.pointerType === "mouse") { const i = onPin(e) ? -1 : at(e); setActive(i < 0 ? null : areas[i]!.id); } return; }
    if (!d.on) { if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 6) return; d.on = true; stage.current?.setPointerCapture(e.pointerId); }
    const w = bus.current.want;
    w.yaw += (e.clientX - d.x) * 0.008; if (!d.touch) w.pitch = Math.max(0.42, Math.min(1.45, w.pitch + (e.clientY - d.y) * 0.006));
    d.x = e.clientX; d.y = e.clientY; kick();
  };
  const up = (e: PointerEvent) => { const d = drag.current; drag.current = null; if (!d || d.on || e.type === "pointercancel") return; const i = at(e); if (i >= 0) { setActive(areas[i]!.id); setSel(areas[i]!.id); } };
  const key = (e: KeyboardEvent) => {
    if (!geo || !areas.length || e.ctrlKey || e.metaKey || e.altKey) return;
    const dir = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, XY>)[e.key];
    const i = Math.max(0, areas.findIndex((a) => a.id === (active ?? sel)));
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); return setSel(areas[i]!.id); }
    let to = e.key === "Home" ? 0 : e.key === "End" ? areas.length - 1 : -1;
    if (dir) {
      const pos = geo.areas.map((a) => project(...a.mid, 0, bus.current.view)); let m = Infinity; to = i;
      pos.forEach((p, j) => { const dx = p[0] - pos[i]![0], dy = p[1] - pos[i]![1], al = dx * dir[0] + dy * dir[1], off = Math.abs(dx * dir[1]) + Math.abs(dy * dir[0]); if (j !== i && al > 1 && off < al * 2.5 && al + off * 2.2 < m) { m = al + off * 2.2; to = j; } });
    }
    if (to < 0) return;
    e.preventDefault(); setActive(areas[to]!.id);
  };
  const say = (i: number) => (known(nums[i]) ? (formatValue ? formatValue(nums[i]!) : String(nums[i])) : T.noData);
  const cur = areas.findIndex((a) => a.id === (active ?? sel)), picked = areas.find((a) => a.id === sel);
  if (!geo) return <p className={cx("lk-pmap__none", className)}>{T.noData}</p>;
  return (
    <div ref={root} className={cx("lk-pmap", className)} role="group" aria-label={label} data-tone={tone} data-mode={on3d ? "3d" : "2d"} style={{ maxWidth: size }}>
      <div ref={stage} className="lk-pmap__stage" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={() => !drag.current && !focused && setActive(null)}>
        {!on3d && <svg className="lk-pmap__flat" aria-hidden="true">{px > 0 && areas.map((a, i) => { const c = shade[i]! < 0 ? "var(--_none)" : mix("var(--_low)", "var(--_high)", shade[i]!); return <g key={a.id} data-area={i}><path fill={`color-mix(in srgb, ${c} 72%, #000)`} /><path fill={c} fillRule="evenodd" /></g>; })}</svg>}
        {use3d && px > 0 && <Suspense fallback={null}><div className="lk-pmap__gl" aria-hidden="true"><Scene bus={bus} geo={geo.areas} shade={shade} pins={okPins} zoom={zoom} colors={{ low, high, none, pin: pinCol }} onReady={() => setReady(true)} onLost={() => { setLost(true); setReady(false); }} /></div></Suspense>}
        {picked && <svg className="lk-pmap__flat" aria-hidden="true"><path className="lk-pmap__sel" data-sel={picked.id} /></svg>}
        <div className="lk-pmap__key" role="listbox" tabIndex={0} aria-label={label} aria-describedby={`${id}-k`} aria-activedescendant={focused && cur >= 0 ? `${id}-${cur}` : undefined} onKeyDown={key} onFocus={() => { setFocused(true); if (cur < 0) setActive(areas[0]?.id ?? null); }} onBlur={() => { setFocused(false); setActive(null); }}>
          {areas.map((a, i) => <span key={a.id} id={`${id}-${i}`} role="option" className="lk-sr-only" aria-selected={a.id === sel}>{values ? `${a.name}: ${say(i)}` : a.name}</span>)}
        </div>
        <div className="lk-pmap__over">
          {active && cur >= 0 && <span data-tip={areas[cur]!.id} className="lk-pmap__tip" aria-hidden="true"><b>{areas[cur]!.name}</b></span>}
          {okPins.length > 0 && <ul aria-label={T.pins}>{okPins.map((p) => <li key={p.id}><button type="button" data-pin={p.id} onClick={() => onPinSelect?.(p)}><svg viewBox="0 0 24 34" aria-hidden="true"><path d="M12 33C10 26 1 21 1 12a11 11 0 0 1 22 0c0 9-9 14-11 21Z" /><circle cx="12" cy="12" r="4.4" /></svg><span>{p.name}</span></button></li>)}</ul>}
        </div>
      </div>
      <p id={`${id}-k`} className="lk-sr-only">{T.keys}</p>
      <div className="lk-pmap__foot">
        <p aria-hidden="true">{cur >= 0 ? <><b>{areas[cur]!.name}</b>{values && <span>{say(cur)}</span>}</> : <span>{T.hint}</span>}</p>
        <button type="button" className="lk-pmap__btn" aria-label={T.left} onClick={() => turnBy(0.5)}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10a6 6 0 1 0 2-4.5M6 2v4h4" /></svg></button>
        <button type="button" className="lk-pmap__btn" aria-label={T.right} onClick={() => turnBy(-0.5)}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M16 10a6 6 0 1 1-2-4.5M14 2v4h-4" /></svg></button>
      </div>
      {picked && renderDetail && <div aria-live="polite">{renderDetail(picked)}</div>}
    </div>
  );
}
