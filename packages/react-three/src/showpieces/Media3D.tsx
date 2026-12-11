/**
 * Media showpieces (batch 7c): CoverFlow3D, RecordDisc3D and GameShelf3D. Each is a DOM component
 * first (real buttons, names, keys, a CSS fallback that works on its own) that lazy-loads a WebGL
 * scene only when WebGL is available. The scene draws behind the same buttons, renders only while
 * something moves and while on screen, caps the pixel ratio, falls back on a lost context and
 * disposes everything on unmount. Nothing here imports three.js: the scenes are a separate chunk.
 */
import { Suspense, lazy, useCallback, useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as RPointerEvent } from "react";
import { cx, useControllableState, useIsoLayoutEffect, useReducedMotion, useWebGL } from "@aadi-ui/react";
import { useVisible } from "../utils";
import { cameraDistance, coverPose, coverSize, springStep } from "./media3d-layout";
import "./media3d.css";

const CoverFlowScene = lazy(() => import("./media3d-scenes").then((m) => ({ default: m.CoverFlowScene })));
const RecordScene = lazy(() => import("./media3d-scenes").then((m) => ({ default: m.RecordScene })));
const ShelfScene = lazy(() => import("./media3d-scenes").then((m) => ({ default: m.ShelfScene })));

/** Shared state between a shell and its scene (mutated in place, never re-rendered). */
export interface CoverFlowBus {
  x: number;
  v: number;
  target: number;
  invalidate: (() => void) | null;
}

function usePolite() {
  const [msg, setMsg] = useState("");
  const say = useCallback((m: string) => setMsg((p) => (p === m ? `${m} ` : m)), []);
  return [msg, say] as const;
}

/* ================================================================== cover flow */

/** One cover. */
export interface CoverFlowItem {
  /** Stable id. */
  id: string;
  /** Title (names and the caption). */
  title: string;
  /** Second line (artist, studio). */
  subtitle?: string;
  /** Square art URL. */
  art: string;
}

/** Props for `CoverFlow3D`. */
export interface CoverFlow3DProps {
  /** Covers in order. */
  items: CoverFlowItem[];
  /** Id of the centre cover (controlled). */
  value?: string;
  /** Initial centre cover when uncontrolled. Default the first. */
  defaultValue?: string;
  /** Called with the new centre cover's id. */
  onValueChange?: (id: string) => void;
  /** Called when the centre cover is pressed (Enter, Space, click). */
  onSelect?: (item: CoverFlowItem) => void;
  /** Accessible name of the carousel (“Featured albums”). */
  label: string;
  /** Height of the stage in px (the caption sits under it). Default 300. */
  height?: number;
  /** Mirror reflections under the covers. Default true. */
  reflection?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Covers in a 3D carousel with reflections. Drag, a horizontal wheel (or any wheel while focused),
 * ←/→, Home/End and the arrow buttons move it; the centre cover is the one Tab stop and is
 * announced politely once the carousel settles. Without WebGL the same buttons are drawn in CSS 3D.
 */
export function CoverFlow3D({ items, value, defaultValue, onValueChange, onSelect, label, height = 300, reflection = true, className }: CoverFlow3DProps) {
  const webgl = useWebGL();
  const reduced = useReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const visible = useVisible(root);
  const [lost, setLost] = useState(false);
  const [ready, setReady] = useState(false);
  const use3d = webgl && !lost;
  const [cur, setCur] = useControllableState(value, defaultValue ?? items[0]?.id ?? "", onValueChange, "CoverFlow3D");
  const idx = Math.max(0, items.findIndex((i) => i.id === cur));
  const n = items.length;
  const bus = useRef<CoverFlowBus>({ x: idx, v: 0, target: idx, invalidate: null });
  const [w, setW] = useState(0);
  const S = coverSize(w || 600, height);
  const rtl = useRef(false);
  const [msg, say] = usePolite();
  const id = useId();

  useIsoLayoutEffect(() => {
    const el = stage.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const m = () => {
      setW(el.clientWidth);
      rtl.current = getComputedStyle(el).direction === "rtl";
    };
    m();
    const ro = new ResizeObserver(m);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const apply = useCallback(() => {
    const el = stage.current;
    if (!el) return;
    const dir = rtl.current ? -1 : 1;
    el.querySelectorAll<HTMLElement>("[data-cf]").forEach((li) => {
      const o = Number(li.dataset.cf) - bus.current.x;
      // Far covers are faded out, not hidden: one may be focused next (End) before the spring arrives.
      li.style.opacity = Math.abs(o) > 6.5 ? "0" : "";
      const p = coverPose(Math.max(-7, Math.min(7, o)), S);
      li.style.transform = `translate3d(${(p.x * dir).toFixed(1)}px, ${(-S * 0.1).toFixed(1)}px, ${p.z.toFixed(1)}px) rotateY(${(p.ry * dir).toFixed(2)}deg)`;
      li.style.zIndex = String(100 - Math.round(Math.abs(o) * 10));
    });
    bus.current.invalidate?.();
  }, [S]);

  const raf = useRef(0);
  const kick = useCallback(() => {
    if (raf.current) return;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      const b = bus.current;
      const st = { x: b.x, v: b.v };
      const moving = springStep(st, b.target, dt);
      b.x = st.x;
      b.v = st.v;
      apply();
      raf.current = moving ? requestAnimationFrame(tick) : 0;
    };
    raf.current = requestAnimationFrame(tick);
  }, [apply]);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const dragging = useRef<{ id: number; x0: number; p0: number; on: boolean; lastX: number; lastT: number; vx: number } | null>(null);
  useEffect(() => {
    bus.current.target = idx;
    if (reduced) {
      bus.current.x = idx;
      bus.current.v = 0;
      apply();
    } else if (!dragging.current?.on) kick();
  }, [idx, reduced, apply, kick]);
  useIsoLayoutEffect(() => apply(), [apply, n, ready, use3d, w]);

  // Announce the centre cover once it settles; focus follows it if focus was inside.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const it = items[idx];
    if (root.current?.contains(document.activeElement)) stage.current?.querySelector<HTMLElement>(`[data-cf="${idx}"] button`)?.focus({ preventScroll: true });
    const t = window.setTimeout(() => it && say(`${idx + 1} of ${n}: ${it.title}${it.subtitle ? `, ${it.subtitle}` : ""}`), 350);
    return () => window.clearTimeout(t);
  }, [idx]); // eslint-disable-line react-hooks/exhaustive-deps

  const go = (i: number) => {
    const c = Math.max(0, Math.min(n - 1, i));
    if (items[c]) setCur(items[c].id);
  };
  const readDir = () => {
    const el = stage.current;
    if (el) rtl.current = getComputedStyle(el).direction === "rtl";
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    readDir();
    const fwd = rtl.current ? "ArrowLeft" : "ArrowRight";
    const back = rtl.current ? "ArrowRight" : "ArrowLeft";
    if (e.key === fwd) go(idx + 1);
    else if (e.key === back) go(idx - 1);
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(n - 1);
    else return;
    e.preventDefault();
  };
  const swallow = useRef(false);
  const down = (e: RPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    readDir();
    dragging.current = { id: e.pointerId, x0: e.clientX, p0: bus.current.x, on: false, lastX: e.clientX, lastT: performance.now(), vx: 0 };
  };
  const move = (e: RPointerEvent<HTMLDivElement>) => {
    const d = dragging.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x0;
    if (!d.on) {
      if (Math.abs(dx) < 6) return;
      d.on = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      cancelAnimationFrame(raf.current);
      raf.current = 0;
    }
    const t = performance.now();
    d.vx = (e.clientX - d.lastX) / Math.max(1, t - d.lastT);
    d.lastX = e.clientX;
    d.lastT = t;
    const dir = rtl.current ? -1 : 1;
    bus.current.x = Math.max(-0.4, Math.min(n - 0.6, d.p0 - (dx * dir) / (S * 0.74)));
    apply();
  };
  const up = (e: RPointerEvent<HTMLDivElement>) => {
    const d = dragging.current;
    dragging.current = null;
    if (!d || !d.on || d.id !== e.pointerId) return;
    swallow.current = true;
    window.setTimeout(() => (swallow.current = false), 60);
    const dir = rtl.current ? -1 : 1;
    const flick = (-d.vx * dir * 260) / (S * 0.74);
    const target = Math.max(0, Math.min(n - 1, Math.round(bus.current.x + flick)));
    bus.current.v = 0;
    if (target === idx) {
      bus.current.target = idx;
      if (reduced) {
        bus.current.x = idx;
        apply();
      } else kick();
    } else go(target);
  };
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    let acc = 0;
    let lastT = 0;
    const onWheel = (e: WheelEvent) => {
      const horiz = Math.abs(e.deltaX) > Math.abs(e.deltaY);
      const engaged = root.current?.contains(document.activeElement) || e.shiftKey;
      const d = horiz ? e.deltaX : engaged ? e.deltaY : 0;
      if (!d) return;
      e.preventDefault();
      const now = performance.now();
      if (now - lastT > 300) acc = 0;
      lastT = now;
      acc += d;
      if (Math.abs(acc) > 60) {
        const step = Math.sign(acc) * (rtl.current && horiz ? -1 : 1);
        acc = 0;
        const i = Number(el.dataset.idx ?? 0) + step;
        const it = items[Math.max(0, Math.min(items.length - 1, i))];
        if (it) setCur(it.id);
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [items, setCur]);

  const it = items[idx];
  return (
    <div ref={root} className={cx("lk-cflow", className)} data-mode={use3d && ready ? "3d" : "fallback"} data-still={reduced || undefined} role="region" aria-roledescription="carousel" aria-labelledby={`${id}-l`} onKeyDown={onKey}>
      <span id={`${id}-l`} className="lk-sr-only">{label}</span>
      <div
        ref={stage}
        className="lk-cflow__stage"
        data-idx={idx}
        style={{ height, perspective: `${cameraDistance(height).toFixed(0)}px`, "--s": `${S}px` } as CSSProperties}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onClickCapture={(e) => {
          if (swallow.current) {
            e.stopPropagation();
            e.preventDefault();
          }
        }}
      >
        {use3d && w > 0 && (
          <Suspense fallback={null}>
            <CoverFlowScene items={items} bus={bus} size={S} reflection={reflection} visible={visible} reduced={reduced} rtl={rtl} onReady={() => setReady(true)} onLost={() => setLost(true)} />
          </Suspense>
        )}
        <ul className="lk-cflow__list" aria-label={label}>
          {items.map((c, i) => (
            <li key={c.id} data-cf={i} className="lk-cflow__li">
              <button type="button" className="lk-cflow__item" tabIndex={i === idx ? 0 : -1} aria-current={i === idx || undefined} onClick={() => (i === idx ? onSelect?.(c) : go(i))}>
                <img className="lk-cflow__art" src={c.art} alt="" draggable={false} loading={Math.abs(i - idx) < 5 ? "eager" : "lazy"} />
                {reflection && <img className="lk-cflow__refl" src={c.art} alt="" draggable={false} loading="lazy" />}
                <span className="lk-sr-only">{`${c.title}${c.subtitle ? `, ${c.subtitle}` : ""}, ${i + 1} of ${n}`}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className="lk-cflow__foot">
        <button type="button" className="lk-cflow__nav" aria-label="Previous" disabled={idx === 0} onClick={() => go(idx - 1)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 6l-6 6 6 6" /></svg>
        </button>
        <p className="lk-cflow__cap" aria-hidden="true">
          <strong>{it?.title}</strong>
          {it?.subtitle && <span>{it.subtitle}</span>}
        </p>
        <button type="button" className="lk-cflow__nav" aria-label="Next" disabled={idx >= n - 1} onClick={() => go(idx + 1)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 6l6 6-6 6" /></svg>
        </button>
      </div>
      <span className="lk-sr-only" role="status" aria-live="polite" aria-atomic="true">{msg}</span>
    </div>
  );
}

/* ================================================================== record disc */

/** Shared state between the record shell and its scene. */
export interface RecordBus {
  angle: number;
  invalidate: (() => void) | null;
}

/** Props for `RecordDisc3D`. */
export interface RecordDisc3DProps {
  /** Spinning (e.g. `useMediaState(controller, s => !s.paused)` from @aadi-ui/media). */
  playing: boolean;
  /** Label art URL (square). */
  art: string;
  /** Record title (for the name). */
  title: string;
  /** Artist (for the name). */
  subtitle?: string;
  /** Edge in px. Default 280. */
  size?: number;
  /** Drag the record to scratch: called with seconds to seek (negative = back). Omit to turn it off. */
  onScratch?: (seconds: number) => void;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * A vinyl record that spins while playing (33⅓ rpm, easing up and down) with its label art and a
 * tonearm that swings in. Optional scratch-to-seek by dragging around the record. Without WebGL it
 * is a CSS record; under Reduce Motion it stays still (the tonearm still shows the state).
 */
export function RecordDisc3D({ playing, art, title, subtitle, size = 280, onScratch, className }: RecordDisc3DProps) {
  const webgl = useWebGL();
  const reduced = useReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const visible = useVisible(root);
  const [lost, setLost] = useState(false);
  const [ready, setReady] = useState(false);
  const use3d = webgl && !lost;
  const bus = useRef<RecordBus>({ angle: 0, invalidate: null });
  const scratch = useRef<{ id: number; a: number } | null>(null);
  const angleAt = (e: { clientX: number; clientY: number }) => {
    const r = root.current!.getBoundingClientRect();
    return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2));
  };
  const down = (e: RPointerEvent<HTMLDivElement>) => {
    if (!onScratch || e.button !== 0) return;
    scratch.current = { id: e.pointerId, a: angleAt(e) };
    e.currentTarget.setPointerCapture(e.pointerId);
    root.current?.setAttribute("data-scratching", "");
  };
  const move = (e: RPointerEvent<HTMLDivElement>) => {
    const s = scratch.current;
    if (!s || s.id !== e.pointerId) return;
    const a = angleAt(e);
    let d = a - s.a;
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    s.a = a;
    bus.current.angle += d;
    root.current?.style.setProperty("--lk-scr", `${((bus.current.angle * 180) / Math.PI).toFixed(1)}deg`);
    bus.current.invalidate?.();
    onScratch?.((d / (Math.PI * 2)) * 1.8);
  };
  const up = () => {
    scratch.current = null;
    root.current?.removeAttribute("data-scratching");
  };
  const name = `Vinyl record: ${title}${subtitle ? ` by ${subtitle}` : ""}, ${playing ? "playing" : "paused"}`;
  return (
    <div
      ref={root}
      className={cx("lk-vinyl", className)}
      data-mode={use3d && ready ? "3d" : "fallback"}
      data-playing={playing || undefined}
      data-still={reduced || undefined}
      data-scratch={onScratch ? "" : undefined}
      role="img"
      aria-label={name}
      style={{ width: size, height: size, "--lk-scr": "0deg" } as CSSProperties}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
    >
      {use3d && (
        <Suspense fallback={null}>
          <RecordScene art={art} bus={bus} playing={playing} reduced={reduced} visible={visible} onReady={() => setReady(true)} onLost={() => setLost(true)} />
        </Suspense>
      )}
      <div className="lk-vinyl__flat" aria-hidden="true">
        <div className="lk-vinyl__scr">
          <div className="lk-vinyl__disc">
            <img className="lk-vinyl__label" src={art} alt="" draggable={false} />
            <span className="lk-vinyl__hole" />
          </div>
        </div>
        <span className="lk-vinyl__arm"><span /></span>
      </div>
    </div>
  );
}

/* ================================================================== game shelf */

/** One game box. */
export interface ShelfGame {
  /** Stable id. */
  id: string;
  /** Title. */
  title: string;
  /** Second line (studio, “Installed”). */
  subtitle?: string;
  /** 2:3 cover art URL. */
  cover: string;
  /** Spine colour. */
  accent?: string;
}

/** Shared state between the shelf shell and its scene. */
export interface ShelfBus {
  hover: number;
  focus: number;
  boxes: { x: number; y: number; w: number; h: number }[];
  invalidate: (() => void) | null;
}

/** Props for `GameShelf3D`. */
export interface GameShelf3DProps {
  /** Games on the shelf, left to right. */
  games: ShelfGame[];
  /** Called when a box is chosen (click, Enter, Space). */
  onSelect?: (game: ShelfGame) => void;
  /** Accessible name of the shelf. */
  label: string;
  /** Stage height in px. Default 280. */
  height?: number;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Game boxes standing on a shelf. Hover or focus tilts a box and pulls it forward; choosing one
 * calls `onSelect` (open your GameDetail). The boxes are real buttons in reading order (one Tab
 * stop, ←/→, Home/End); without WebGL they are CSS 3D boxes on a CSS shelf.
 */
export function GameShelf3D({ games, onSelect, label, height = 280, className }: GameShelf3DProps) {
  const webgl = useWebGL();
  const reduced = useReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLUListElement>(null);
  const visible = useVisible(root);
  const [lost, setLost] = useState(false);
  const [ready, setReady] = useState(false);
  const use3d = webgl && !lost;
  const [active, setActive] = useState(0);
  const bus = useRef<ShelfBus>({ hover: -1, focus: -1, boxes: [], invalidate: null });
  const [measured, setMeasured] = useState(0);
  const [w, setW] = useState(0);
  const bw = Math.round(Math.max(56, Math.min(132, height * 0.46, w ? (w - 24) / (games.length * 1.24 + 0.6) : 132)));
  useIsoLayoutEffect(() => {
    const el = root.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    setW(el.clientWidth);
    return () => ro.disconnect();
  }, []);
  useIsoLayoutEffect(() => {
    const el = root.current;
    if (!el || !w) return;
    const r = el.getBoundingClientRect();
    bus.current.boxes = Array.from(el.querySelectorAll<HTMLElement>("[data-shelf]")).map((b) => {
      const q = b.getBoundingClientRect();
      return { x: q.left - r.left + q.width / 2 - r.width / 2, y: r.height / 2 - (q.top - r.top + q.height / 2), w: q.width, h: q.height };
    });
    setMeasured((x) => x + 1);
    bus.current.invalidate?.();
  }, [games.length, bw, w, height]);
  const set = (k: "hover" | "focus", i: number) => {
    bus.current[k] = i;
    bus.current.invalidate?.();
  };
  const onKey = (e: KeyboardEvent<HTMLUListElement>) => {
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    let n = active;
    if (e.key === (rtl ? "ArrowLeft" : "ArrowRight")) n = active + 1;
    else if (e.key === (rtl ? "ArrowRight" : "ArrowLeft")) n = active - 1;
    else if (e.key === "Home") n = 0;
    else if (e.key === "End") n = games.length - 1;
    else return;
    e.preventDefault();
    n = Math.max(0, Math.min(games.length - 1, n));
    setActive(n);
    row.current?.querySelector<HTMLElement>(`[data-shelf="${n}"]`)?.focus();
  };
  return (
    <div ref={root} className={cx("lk-gshelf", className)} data-mode={use3d && ready ? "3d" : "fallback"} data-still={reduced || undefined} style={{ height, "--bw": `${bw}px` } as CSSProperties}>
      {use3d && measured > 0 && (
        <Suspense fallback={null}>
          <ShelfScene games={games} bus={bus} version={measured} reduced={reduced} visible={visible} onReady={() => setReady(true)} onLost={() => setLost(true)} />
        </Suspense>
      )}
      <div className="lk-gshelf__unit">
      <ul ref={row} className="lk-gshelf__row" aria-label={label} onKeyDown={onKey}>
        {games.map((g, i) => (
          <li key={g.id} className="lk-gshelf__li">
            <button
              type="button"
              className="lk-gshelf__box"
              data-shelf={i}
              tabIndex={i === active ? 0 : -1}
              style={{ "--spine": g.accent ?? "#3a3a3c" } as CSSProperties}
              onClick={() => onSelect?.(g)}
              onFocus={() => (setActive(i), set("focus", i))}
              onBlur={() => set("focus", -1)}
              onPointerEnter={(e) => e.pointerType === "mouse" && set("hover", i)}
              onPointerLeave={() => set("hover", -1)}
            >
              <span className="lk-gshelf__front"><img src={g.cover} alt="" draggable={false} loading="lazy" /></span>
              <span className="lk-gshelf__side" aria-hidden="true" />
              <span className="lk-gshelf__top" aria-hidden="true" />
              <span className="lk-sr-only">{`${g.title}${g.subtitle ? `, ${g.subtitle}` : ""}, ${i + 1} of ${games.length}`}</span>
            </button>
          </li>
        ))}
      </ul>
      <div className="lk-gshelf__plank" aria-hidden="true" />
      </div>
    </div>
  );
}
