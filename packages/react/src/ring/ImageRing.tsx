import { useCallback, useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cx } from "../utils";
import { useControllableState, useIsoLayoutEffect } from "../hooks";
import { useReducedMotion } from "../provider";
import "./ring.css";

export interface RingImage {
  /** Stable id. */
  id: string;
  src: string;
  /** What the picture shows; also its button's name. */
  alt: string;
  /** Text under the ring when it's in front. Default: `alt`. */
  caption?: ReactNode;
}
export interface ImageRingProps {
  /** Pictures in order. */
  images: RingImage[];
  /** Accessible name ("Places we've been"). */
  label: string;
  /** Id of the picture in front (controlled). */
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  /** Called when the picture in front is pressed. */
  onSelect?: (image: RingImage) => void;
  /** Width of a picture in px; it shrinks on narrow screens. Default 220. */
  itemWidth?: number;
  /** Width divided by height. Default 0.75 (portrait). */
  ratio?: number;
  /** Names of the two buttons. */
  labels?: Partial<{ previous: string; next: string }>;
  className?: string;
}
const mod = (a: number, n: number) => ((a % n) + n) % n;

/**
 * Pictures standing in a circle. Drag, flick, use the arrow keys or the buttons;
 * the one in front opens. Plain CSS 3D, so there's no three.js to download. Six or
 * more go all the way round; fewer stop at each end.
 */
export function ImageRing({ images, label, value, defaultValue, onValueChange, onSelect, itemWidth = 220, ratio = 0.75, labels, className }: ImageRingProps) {
  const n = images.length, loop = n >= 6, step = 360 / Math.max(n, 6);
  const [cur, setCur] = useControllableState(value, defaultValue ?? images[0]?.id ?? "", onValueChange, "ImageRing");
  const idx = Math.max(0, images.findIndex((i) => i.id === cur)), reduced = useReducedMotion(), id = useId();
  const stage = useRef<HTMLDivElement>(null), pos = useRef({ x: idx, v: 0, to: idx }), raf = useRef(0);
  const [w, setW] = useState(600), [broken, setBroken] = useState<Record<string, boolean>>({});
  const iw = Math.min(itemWidth, w * 0.56), radius = Math.max(iw * 1.02, (iw * 0.56) / Math.tan((step * Math.PI) / 360));
  const live = useRef({ n, step, radius, iw, loop, reduced }); live.current = { n, step, radius, iw, loop, reduced };

  useIsoLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const m = () => el.clientWidth && setW(el.clientWidth);
    m();
    const ro = new ResizeObserver(m);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const apply = useCallback(() => {
    const L = live.current;
    stage.current?.querySelectorAll<HTMLElement>("[data-i]").forEach((el) => {
      let o = Number(el.dataset.i) - pos.current.x;
      if (L.loop) o = mod(o + L.n / 2, L.n) - L.n / 2;
      const deg = o * L.step, front = Math.cos((deg * Math.PI) / 180);
      el.style.transform = `translateZ(${(-L.radius).toFixed(1)}px) rotateY(${deg.toFixed(2)}deg) translateZ(${L.radius.toFixed(1)}px)`;
      el.style.zIndex = String(Math.round(front * 100) + 100);
      el.style.setProperty("--_dim", (0.42 + 0.58 * Math.max(0, front) ** 1.5).toFixed(3));
      // A big ring only shows its near part, and the far side never catches a press.
      el.style.visibility = Math.abs(deg) > 180.01 || (L.n > 14 && front < -0.2) ? "hidden" : "";
      el.toggleAttribute("data-far", front < 0.2);
    });
  }, []);
  const kick = useCallback(() => {
    if (raf.current) return;
    let last = performance.now();
    const tick = (now: number) => {
      const p = pos.current, dt = Math.min(0.032, (now - last) / 1000);
      last = now;
      if (live.current.reduced) { p.x = p.to; p.v = 0; } else { p.v += ((p.to - p.x) * 120 - p.v * 21) * dt; p.x += p.v * dt; }
      const rest = Math.abs(p.to - p.x) < 0.001 && Math.abs(p.v) < 0.01;
      if (rest) { p.x = p.to; p.v = 0; }
      apply();
      raf.current = rest ? 0 : requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  }, [apply]);
  useEffect(() => () => { cancelAnimationFrame(raf.current); raf.current = 0; }, []);
  useIsoLayoutEffect(apply, [apply, w, n, iw, ratio]);
  useEffect(() => { const p = pos.current; let d = idx - p.to; if (loop) d = mod(d + n / 2, n) - n / 2; if (Math.abs(d) > 1e-6) { p.to += d; kick(); } }, [idx, n, loop, kick]);

  const go = (to: number) => { const k = loop ? mod(to, n) : Math.max(0, Math.min(n - 1, to)); if (images[k]) setCur(images[k].id); };
  const drag = useRef<{ x: number; t: number; v: number; on: boolean; id: number } | null>(null), dragged = useRef(false);
  const down = (e: PointerEvent) => { dragged.current = false; if (!e.button && n > 1) drag.current = { x: e.clientX, t: e.timeStamp, v: 0, on: false, id: e.pointerId }; };
  const move = (e: PointerEvent) => {
    const d = drag.current, p = pos.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    if (!d.on) { if (Math.abs(dx) < 6) return; d.on = dragged.current = true; stage.current?.setPointerCapture(e.pointerId); cancelAnimationFrame(raf.current); raf.current = 0; p.v = 0; }
    const by = -dx / (iw * 0.8), edge = !loop && (p.x + by < 0 || p.x + by > n - 1);
    p.x += edge ? by * 0.3 : by; d.v = d.v * 0.6 + (by / Math.max(0.008, (e.timeStamp - d.t) / 1000)) * 0.4; d.x = e.clientX; d.t = e.timeStamp;
    apply();
  };
  const up = (e: PointerEvent) => {
    const d = drag.current, p = pos.current; drag.current = null;
    if (!d?.on) return;
    const v = e.timeStamp - d.t > 90 ? 0 : Math.max(-14, Math.min(14, d.v)); let to = Math.round(p.x + v * 0.18);
    if (!loop) to = Math.max(0, Math.min(n - 1, to));
    p.v = reduced ? 0 : v; p.to = to; go(to); kick();
  };
  const press = (i: number) => { if (dragged.current) { dragged.current = false; return; } if (i === idx) onSelect?.(images[i]!); else go(i); };
  const key = (e: KeyboardEvent) => {
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl", to = e.key === "ArrowRight" ? idx + (rtl ? -1 : 1) : e.key === "ArrowLeft" ? idx + (rtl ? 1 : -1) : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : null;
    if (to === null) return;
    e.preventDefault(); go(to);
    requestAnimationFrame(() => stage.current?.querySelector<HTMLElement>("[tabindex='0']")?.focus({ preventScroll: true }));
  };
  if (!n) return null;
  const front = images[idx]!;
  return (
    <div className={cx("lk-imgring", className)} role="group" aria-roledescription="carousel" aria-label={label}>
      <div ref={stage} className="lk-imgring__stage" style={{ height: iw / ratio + 44, "--w": `${iw}px`, "--r": ratio } as CSSProperties} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key}>
        <ul>
          {images.map((im, i) => (
            <li key={im.id} data-i={i}>
              <button type="button" tabIndex={i === idx ? 0 : -1} aria-current={i === idx || undefined} aria-label={im.alt} onClick={() => press(i)}>
                {broken[im.id] ? <span>{im.alt}</span> : <img src={im.src} alt="" draggable={false} loading={Math.abs(i - idx) > 4 && n - Math.abs(i - idx) > 4 ? "lazy" : undefined} onError={() => setBroken((b) => ({ ...b, [im.id]: true }))} />}
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className="lk-imgring__foot">
        {n > 1 && <button type="button" aria-label={labels?.previous ?? "Previous"} disabled={!loop && idx === 0} onClick={() => go(idx - 1)}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12 5l-5 5 5 5" /></svg></button>}
        <p id={id} aria-live="polite">{front.caption ?? front.alt}</p>
        {n > 1 && <button type="button" aria-label={labels?.next ?? "Next"} disabled={!loop && idx === n - 1} onClick={() => go(idx + 1)}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M8 5l5 5-5 5" /></svg></button>}
      </div>
    </div>
  );
}
