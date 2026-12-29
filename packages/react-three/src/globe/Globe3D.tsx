import { Suspense, lazy, useCallback, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import { cx, useControllableState, useIsoLayoutEffect, useReducedMotion, useWebGL } from "@aadi-ui/react";
import { cappedDpr } from "@aadi-ui/core";
import { useCssVar, useLatest, useVisible } from "../utils";
import { arcPoints, goodPlace, landDots, toVec, turn, wrapLng, type V3 } from "./geo";
import "./globe.css";

const Scene = lazy(() => import("./globe-scene"));

/** One place on the globe. */
export interface GlobePlace {
  /** Stable id. */
  id: string;
  /** Name, shown when it's chosen, hovered or focused. */
  name: string;
  /** Second line ("12 projects"). */
  detail?: ReactNode;
  /** Longitude in degrees, east positive. */
  lng: number;
  /** Latitude in degrees, north positive. */
  lat: number;
}
/** A line between two places. */
export interface GlobeArc {
  /** Place id it starts from. */
  from: string;
  /** Place id it goes to. */
  to: string;
}
/** Shared state between the shell and its scene (mutated in place, never re-rendered). */
export interface GlobeBus { lng: number; lat: number; vx: number; vy: number; target: { lng: number; lat: number } | null; speed: number; time: number; invalidate: (() => void) | null }

export interface Globe3DProps {
  /** Places with pins. Ones with impossible coordinates are left out. */
  places: GlobePlace[];
  /** Lines between places, by id. Lines to unknown places, or from a place to itself, are left out. */
  arcs?: GlobeArc[];
  /** Accessible name ("Where our teams are"). */
  label: string;
  /** Chosen place id (controlled). The globe turns to it. */
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (id: string) => void;
  /** Turn slowly by itself. Never with Reduce Motion. Default true. */
  spin?: boolean;
  /** Widest it gets, in px. Default 460. */
  size?: number;
  /** Colour of pins and lines. Default "blue". */
  tone?: "blue" | "green" | "orange" | "red" | "purple";
  /** Longitude and latitude facing the viewer at first. Default India. */
  defaultView?: { lng: number; lat: number };
  /** Words for the buttons and the line list, to translate them. */
  labels?: Partial<{ pause: string; play: string; previous: string; next: string; hint: string; route: (from: string, to: string) => string }>;
  className?: string;
}
const TEXT = { pause: "Pause the globe", play: "Turn the globe", previous: "Previous place", next: "Next place", hint: "Choose a place", route: (a: string, b: string) => `${a} to ${b}` };
const MAX_LAT = 80;

/**
 * A globe of land dots with pins and arcs. Pins are real buttons in reading
 * order: reaching one on the far side turns the globe to it. No national borders
 * are drawn. Without WebGL the same globe is drawn on a 2D canvas.
 */
export function Globe3D({ places, arcs = [], label, value, defaultValue = null, onValueChange, spin = true, size = 460, tone = "blue", defaultView = { lng: 78, lat: 18 }, labels, className }: Globe3DProps) {
  const T = { ...TEXT, ...labels };
  const webgl = useWebGL(), reduced = useReducedMotion(), id = useId();
  const root = useRef<HTMLDivElement>(null), stage = useRef<HTMLDivElement>(null), flat = useRef<HTMLCanvasElement>(null);
  const visible = useVisible(root);
  const [lost, setLost] = useState(false), [ready, setReady] = useState(false), [px, setPx] = useState(0);
  const [cur, setCur] = useControllableState<string | null>(value, defaultValue, onValueChange as (v: string | null) => void, "Globe3D");
  const [paused, setPaused] = useState(false), [hold, setHold] = useState(false);
  const good = useMemo(() => places.filter(goodPlace), [places]);
  const vecs = useMemo(() => new Map(good.map((p) => [p.id, toVec(p.lng, p.lat)])), [good]);
  const lines = useMemo(() => arcs.flatMap((a) => { const f = vecs.get(a.from), t = vecs.get(a.to), pts = f && t ? arcPoints(f, t) : []; return pts.length ? [{ ...a, pts }] : []; }), [arcs, vecs]);
  const first = good.find((p) => p.id === cur);
  const bus = useRef<GlobeBus>({ lng: first?.lng ?? defaultView.lng, lat: first?.lat ?? defaultView.lat, vx: 0, vy: 0, target: null, speed: 0, time: 0, invalidate: null });
  const dots = useCssVar(root, "--_dots", "#7d8794"), sea = useCssVar(root, "--_sea", "#eef2f7"), ink = useCssVar(root, "--_ink", "#0070ee");
  const auto = spin && !reduced && !paused, R = px * 0.385, use3d = webgl && !lost;
  const live = useLatest({ auto, hold, reduced, R, px, use3d: use3d && ready, good, vecs, lines, dots, sea, ink });

  useIsoLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const m = () => setPx(el.clientWidth);
    m();
    const ro = new ResizeObserver(m);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /** Put the buttons where the globe is, and draw the flat version when there's no WebGL. */
  const apply = useCallback(() => {
    const b = bus.current, L = live.current;
    stage.current?.querySelectorAll<HTMLElement>("[data-place]").forEach((el) => {
      const v = L.vecs.get(el.dataset.place!);
      if (!v) return;
      const [x, y, z] = turn(v, b.lng, b.lat);
      el.style.transform = `translate(${(x * L.R).toFixed(1)}px, ${(-y * L.R).toFixed(1)}px)`;
      el.toggleAttribute("data-back", z < 0.06);
      el.toggleAttribute("data-flip", x > 0);
    });
    b.invalidate?.();
    const c = flat.current, g = !L.use3d && c?.getContext("2d");
    if (!c || !g || !L.px) return;
    const k = cappedDpr(2), w = Math.round(L.px * k);
    if (c.width !== w) c.width = c.height = w;
    g.setTransform(k, 0, 0, k, w / 2, w / 2);
    g.clearRect(-L.px / 2, -L.px / 2, L.px, L.px);
    g.fillStyle = L.sea; g.beginPath(); g.arc(0, 0, L.R, 0, 7); g.fill();
    const d = landDots(), s = Math.max(1.1, L.R / 130);
    g.fillStyle = L.dots;
    for (let i = 0; i < d.length; i += 3) { const [x, y, z] = turn([d[i]!, d[i + 1]!, d[i + 2]!], b.lng, b.lat); if (z > 0.04) { g.globalAlpha = Math.min(1, 0.25 + z); g.fillRect(x * L.R - s / 2, -y * L.R - s / 2, s, s); } }
    g.globalAlpha = 1; g.strokeStyle = L.ink; g.lineWidth = 1.8; g.lineCap = "round";
    for (const a of L.lines) { g.beginPath(); let on = false; for (const p of a.pts) { const [x, y, z] = turn(p as V3, b.lng, b.lat), hid = z < 0 && Math.hypot(x, y) < 1; if (hid) on = false; else { if (on) g.lineTo(x * L.R, -y * L.R); else g.moveTo(x * L.R, -y * L.R); on = true; } } g.stroke(); }
  }, [live]);

  const raf = useRef(0), drag = useRef<{ x: number; y: number; id: number; on: boolean; t: number } | null>(null);
  const kick = useCallback(() => {
    if (raf.current) return;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000), b = bus.current, L = live.current;
      last = now; b.time += dt;
      let moving = false;
      if (b.target) {
        const dl = wrapLng(b.target.lng - b.lng), da = b.target.lat - b.lat, k = L.reduced ? 1 : 1 - Math.exp(-dt * 6);
        b.lng += dl * k; b.lat += da * k; b.vx = b.vy = 0;
        if (Math.abs(dl) + Math.abs(da) < 0.05) { b.lng = b.target.lng; b.lat = b.target.lat; b.target = null; } else moving = true;
      } else if (!drag.current?.on) {
        const f = Math.exp(-dt * 3.2);
        b.lng += b.vx * dt; b.lat = Math.max(-MAX_LAT, Math.min(MAX_LAT, b.lat + b.vy * dt)); b.vx *= f; b.vy *= f;
        moving = Math.abs(b.vx) + Math.abs(b.vy) > 0.4;
      }
      const want = L.auto && !L.hold && !drag.current && !b.target ? 6 : 0;
      b.speed += (want - b.speed) * (1 - Math.exp(-dt * 4));
      if (b.speed > 0.02) b.lng -= b.speed * dt;
      b.lng = wrapLng(b.lng);
      apply();
      // The light running along the arcs needs frames too, for as long as the globe is allowed to move.
      raf.current = moving || drag.current?.on || L.auto || b.speed > 0.02 ? requestAnimationFrame(tick) : 0;
    };
    raf.current = requestAnimationFrame(tick);
  }, [apply, live]);
  useEffect(() => { if (visible) kick(); else { cancelAnimationFrame(raf.current); raf.current = 0; } }, [visible, auto, kick]);
  useEffect(() => () => { cancelAnimationFrame(raf.current); raf.current = 0; }, []);
  useIsoLayoutEffect(apply, [apply, px, good, lines, dots, sea, ink, use3d, ready]);

  const face = useCallback((p: GlobePlace) => { bus.current.target = { lng: p.lng, lat: Math.max(-MAX_LAT, Math.min(MAX_LAT, p.lat)) }; kick(); }, [kick]);
  const seen = useRef(cur);
  useEffect(() => { if (seen.current === cur) return; seen.current = cur; const p = good.find((x) => x.id === cur); if (p) face(p); }, [cur, good, face]);

  const down = (e: PointerEvent) => { if (e.button) return; drag.current = { x: e.clientX, y: e.clientY, id: e.pointerId, on: false, t: e.timeStamp }; };
  const move = (e: PointerEvent) => {
    const d = drag.current, b = bus.current;
    if (!d || d.id !== e.pointerId || !R) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (!d.on) { if (Math.hypot(dx, dy) < 5) return; d.on = true; b.target = null; stage.current?.setPointerCapture(e.pointerId); kick(); }
    const k = 57.3 / R, dt = Math.max(0.008, (e.timeStamp - d.t) / 1000), touch = e.pointerType === "touch";
    b.lng -= dx * k; if (!touch) b.lat = Math.max(-MAX_LAT, Math.min(MAX_LAT, b.lat + dy * k));
    b.vx = b.vx * 0.5 - ((dx * k) / dt) * 0.5; b.vy = touch ? 0 : b.vy * 0.5 + ((dy * k) / dt) * 0.5;
    d.x = e.clientX; d.y = e.clientY; d.t = e.timeStamp;
  };
  const dragged = useRef(false);
  const up = (e: PointerEvent) => { const d = drag.current; drag.current = null; dragged.current = !!d?.on; if (!d?.on) return; const b = bus.current; if (e.timeStamp - d.t > 80 || reduced) b.vx = b.vy = 0; b.vx = Math.max(-260, Math.min(260, b.vx)); b.vy = Math.max(-160, Math.min(160, b.vy)); kick(); };

  const at = good.findIndex((p) => p.id === cur);
  const go = (n: number) => { const p = good[(n + good.length) % good.length]; if (p) { setCur(p.id); face(p); } };
  const keys = (e: KeyboardEvent, i: number) => {
    const to = e.key === "ArrowRight" || e.key === "ArrowDown" ? i + 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? good.length - 1 : null;
    if (to === null) return;
    e.preventDefault();
    const p = good[(to + good.length) % good.length]!;
    [...(stage.current?.querySelectorAll<HTMLElement>("[data-place]") ?? [])].find((x) => x.dataset.place === p.id)?.focus();
  };
  const [tab, setTab] = useState<string | null>(null);
  const stop = good.some((p) => p.id === (tab ?? cur)) ? (tab ?? cur) : good[0]?.id;
  const name = (pid: string) => good.find((p) => p.id === pid)?.name ?? "";
  const shown = at >= 0 ? good[at]! : null;

  return (
    <div ref={root} className={cx("lk-globe", className)} role="group" aria-label={label} data-tone={tone} data-mode={use3d && ready ? "3d" : "2d"} style={{ maxWidth: size }}
      onPointerEnter={(e) => e.pointerType === "mouse" && setHold(true)} onPointerLeave={() => setHold(false)} onFocus={() => setHold(true)} onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setHold(false)}>
      <div ref={stage} className="lk-globe__stage" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onClickCapture={(e: MouseEvent) => { if (dragged.current && e.detail) { e.stopPropagation(); dragged.current = false; } }}>
        <span className="lk-globe__glow" aria-hidden="true" />
        {!(use3d && ready) && <canvas ref={flat} className="lk-globe__flat" aria-hidden="true" />}
        {use3d && px > 0 && <Suspense fallback={null}><div className="lk-globe__gl" aria-hidden="true"><Scene bus={bus} R={R} arcs={lines} dots={dots} sea={sea} ink={ink} pulse={auto} onReady={() => setReady(true)} onLost={() => { setLost(true); setReady(false); }} /></div></Suspense>}
        <ul className="lk-globe__places">
          {good.map((p, i) => (
            <li key={p.id}>
              <button type="button" data-place={p.id} tabIndex={p.id === stop ? 0 : -1} aria-current={p.id === cur || undefined} onKeyDown={(e) => keys(e, i)}
                onFocus={(e) => { setTab(p.id); if (e.currentTarget.hasAttribute("data-back") || e.currentTarget.matches(":focus-visible")) face(p); }} onClick={() => { setCur(p.id); face(p); }}>
                <i aria-hidden="true" /><span>{p.name}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      {lines.length > 0 && <ul className="lk-sr-only">{lines.map((a, i) => <li key={i}>{T.route(name(a.from), name(a.to))}</li>)}</ul>}
      <div className="lk-globe__foot">
        {good.length > 1 && <button type="button" className="lk-globe__btn" aria-label={T.previous} onClick={() => go(at < 0 ? good.length - 1 : at - 1)}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12 5l-5 5 5 5" /></svg></button>}
        <p id={id} aria-live="polite">{shown ? <><b>{shown.name}</b>{shown.detail && <span>{shown.detail}</span>}</> : good.length > 0 && <span>{T.hint}</span>}</p>
        {good.length > 1 && <button type="button" className="lk-globe__btn" aria-label={T.next} onClick={() => go(at + 1)}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M8 5l5 5-5 5" /></svg></button>}
        {spin && !reduced && <button type="button" className="lk-globe__btn" aria-label={paused ? T.play : T.pause} onClick={() => setPaused(!paused)}><svg viewBox="0 0 20 20" aria-hidden="true">{paused ? <path d="M7.5 5v10l7.5-5z" className="lk-globe__solid" /> : <path d="M7.5 5v10M12.5 5v10" />}</svg></button>}
      </div>
    </div>
  );
}
