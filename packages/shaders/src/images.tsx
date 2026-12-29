import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { animate } from "motion/react";
import { hexToRgb01 } from "@aadi-ui/core";
import { useReducedMotion } from "@aadi-ui/react";
import type { ShaderSurface } from "./engine";
import { ditherGlsl, foilGlsl, lensGlsl, rippleGlsl, transitionGlsl } from "./glsl";
import { ShaderCanvas, cx, useShaderImages } from "./ShaderCanvas";

export interface ShaderImageProps {
  /** Image URL. Images from another site need CORS headers; without them the plain image shows. */
  src: string;
  /** Describes the image. Empty for decoration. */
  alt: string;
  /** Width divided by height, reserved before the image loads. Default 4/3. */
  ratio?: number;
  className?: string;
  style?: CSSProperties;
}

const box = (ratio: number, style?: CSSProperties) => ({ aspectRatio: String(ratio), ...style });

export interface RippleImageProps extends ShaderImageProps {
  /** Wave strength. Default 1. */
  amount?: number;
  /** Also leave small ripples where a mouse moves. Default true. */
  trail?: boolean;
}

/** A photo like the surface of water: tap it for a ripple. With Reduce Motion it is a plain photo. */
export function RippleImage({ src, alt, ratio = 4 / 3, amount = 1, trail = true, className, style }: RippleImageProps) {
  const reduced = useReducedMotion();
  const imgs = useShaderImages([src]);
  const surface = useRef<ShaderSurface | null>(null);
  const drops = useRef(new Float32Array(24));
  const next = useRef(0);
  const last = useRef({ x: 0, y: 0 });
  const drop = (e: PointerEvent<HTMLElement>, strength: number) => {
    const s = surface.current;
    if (!s || reduced) return;
    const r = e.currentTarget.getBoundingClientRect();
    drops.current.set([(e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height, s.time, strength], next.current * 4);
    next.current = (next.current + 1) % 6;
    s.set({ uDrops: drops.current });
    s.run(2.7);
  };
  return (
    <div
      className={cx("lk-shimg", className)}
      style={box(ratio, style)}
      onPointerDown={(e) => drop(e, 1)}
      onPointerMove={(e) => {
        if (!trail || e.pointerType !== "mouse") return;
        if (Math.hypot(e.clientX - last.current.x, e.clientY - last.current.y) < 46) return;
        last.current = { x: e.clientX, y: e.clientY };
        drop(e, 0.32);
      }}
    >
      <img src={src} alt={alt} draggable={false} />
      {imgs && !reduced && <ShaderCanvas fragment={rippleGlsl} images={imgs} uniforms={{ uAmount: amount }} paused surfaceRef={surface} />}
    </div>
  );
}

export type ImageEffect = "dissolve" | "ripple" | "melt" | "pixels";
const EFFECTS: ImageEffect[] = ["dissolve", "ripple", "melt", "pixels"];

export interface ImageTransitionProps {
  /** The photos. */
  images: { src: string; alt: string }[];
  /** Which one shows. Change it to play the transition. */
  index: number;
  /** Default "dissolve". */
  effect?: ImageEffect;
  /** Length in seconds. Default 1.1. */
  duration?: number;
  /** Width divided by height. Default 16/9. */
  ratio?: number;
  className?: string;
  style?: CSSProperties;
}

/** Shader transitions between photos. Without WebGL or with Reduce Motion the photo simply changes. */
export function ImageTransition({ images, index, effect = "dissolve", duration = 1.1, ratio = 16 / 9, className, style }: ImageTransitionProps) {
  const reduced = useReducedMotion();
  const all = useShaderImages(images.map((i) => i.src));
  const surface = useRef<ShaderSurface | null>(null);
  const to = Math.min(images.length - 1, Math.max(0, index));
  const from = useRef(to);
  const [run, setRun] = useState<{ a: number; b: number } | null>(null);

  useEffect(() => {
    if (from.current === to) return;
    const a = from.current;
    from.current = to;
    if (reduced || !all) return;
    setRun({ a, b: to });
  }, [to, reduced, all]);
  const pair = useMemo(() => (run && all ? [all[run.a]!, all[run.b]!] : null), [run, all]);
  useEffect(() => {
    if (!pair) return;
    const c = animate(0, 1, { duration, ease: [0.45, 0, 0.25, 1], onUpdate: (v) => surface.current?.set({ uProgress: v }), onComplete: () => setRun(null) });
    return () => c.stop();
  }, [pair, duration]);

  const img = images[to];
  return (
    <div className={cx("lk-shimg", className)} style={box(ratio, style)}>
      {img && <img src={img.src} alt={img.alt} draggable={false} />}
      {pair && <ShaderCanvas key={`${run!.a}-${run!.b}`} fragment={transitionGlsl} images={pair} uniforms={{ uEffect: EFFECTS.indexOf(effect) }} paused surfaceRef={surface} />}
    </div>
  );
}

export interface DitherImageProps extends ShaderImageProps {
  /** "dither" is crisp retro pixels, "halftone" is newsprint dots. Default "dither". */
  mode?: "dither" | "halftone";
  /** Pixel or dot size. Default 3. */
  cell?: number;
  /** Dark colour, hex. Default "#16161a". */
  ink?: string;
  /** Light colour, hex. Default "#f3efe6". */
  paper?: string;
  /** Default 1.25. */
  contrast?: number;
}

/** Two-colour print look for photos and posters. A still effect: nothing moves. */
export function DitherImage({ src, alt, ratio = 4 / 3, mode = "dither", cell = 3, ink = "#16161a", paper = "#f3efe6", contrast = 1.25, className, style }: DitherImageProps) {
  const imgs = useShaderImages([src]);
  return (
    <div className={cx("lk-shimg", className)} style={box(ratio, style)}>
      <img src={src} alt={alt} draggable={false} />
      {imgs && <ShaderCanvas fragment={ditherGlsl} images={imgs} paused uniforms={{ uCell: Math.max(1, cell), uMode: mode === "halftone" ? 1 : 0, uContrast: contrast, uInk: hexToRgb01(ink), uPaper: hexToRgb01(paper) }} />}
    </div>
  );
}

export interface HoloFoilProps {
  /** The card, ticket or badge. Its own corner radius clips the foil. */
  children: ReactNode;
  /** How bright the foil is, 0–1. Default 0.7. */
  strength?: number;
  className?: string;
  style?: CSSProperties;
}

/** Holographic foil laid over any card; the rainbow shifts as the pointer moves. */
export function HoloFoil({ children, strength = 0.7, className, style }: HoloFoilProps) {
  const host = useRef<HTMLDivElement>(null);
  const surface = useRef<ShaderSurface | null>(null);
  const move = (e: PointerEvent) => {
    const r = host.current!.getBoundingClientRect();
    surface.current?.set({ uPointer: [(e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height], uHover: 1 });
  };
  return (
    <div ref={host} className={cx("lk-foil", className)} style={style} onPointerMove={move} onPointerLeave={() => surface.current?.set({ uHover: 0 })}>
      {children}
      <ShaderCanvas fragment={foilGlsl} paused uniforms={{ uStrength: strength }} surfaceRef={surface} className="lk-foil__layer" />
    </div>
  );
}

export interface LiquidGlassLensProps extends ShaderImageProps {
  /** Lens width in px. Default 180. */
  width?: number;
  /** Lens height in px. Default 120. */
  height?: number;
  /** Corner radius in px. Default: fully round ends. */
  radius?: number;
  /** Magnification in the middle. Default 1.15. */
  zoom?: number;
  /** How strongly the rim bends the picture. Default 1. */
  bend?: number;
  /** Colour fringe at the rim. Default 1. */
  fringe?: number;
  /** Frosting in px. 0 is clear glass. Default 0. */
  frost?: number;
  /** Starting centre, 0–1 from the top left. Default the middle. */
  defaultPosition?: { x: number; y: number };
  /** Let people move it by dragging or with the arrow keys. Default true. */
  draggable?: boolean;
  /** Accessible name of the lens handle. Default "Glass lens". */
  label?: string;
  /** Content on the glass. */
  children?: ReactNode;
}

/**
 * Clear glass that really refracts the photo behind it: the rim bends and fringes the picture,
 * which CSS blur can't do. Without WebGL it falls back to the kit's frosted glass.
 */
export function LiquidGlassLens({ src, alt, ratio = 4 / 3, width = 180, height = 120, radius, zoom = 1.15, bend = 1, fringe = 1, frost = 0, defaultPosition, draggable = true, label = "Glass lens", children, className, style }: LiquidGlassLensProps) {
  const imgs = useShaderImages([src]);
  const surface = useRef<ShaderSurface | null>(null);
  const host = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ x: defaultPosition?.x ?? 0.5, y: defaultPosition?.y ?? 0.5 });
  const [ok, setOk] = useState(false);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const grab = useRef<{ dx: number; dy: number } | null>(null);
  const r = Math.min(radius ?? 999, Math.min(width, height) / 2);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    const s = surface.current;
    if (!s || !size.w) return;
    s.set({ uCenter: [pos.x * size.w, (1 - pos.y) * size.h], uHalf: [width / 2, height / 2], uRadius: r, uZoom: zoom, uBend: bend, uFringe: fringe, uFrost: frost });
  }, [pos, size, width, height, r, zoom, bend, fringe, frost, ok]);

  const clamp = (x: number, y: number) => setPos({ x: Math.min(1, Math.max(0, x)), y: Math.min(1, Math.max(0, y)) });
  const key = (e: KeyboardEvent) => {
    const d = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[e.key];
    if (!d) return;
    e.preventDefault();
    const step = e.shiftKey ? 0.1 : 0.03;
    clamp(pos.x + d[0] * step, pos.y + d[1] * step);
  };
  const place: CSSProperties = { left: `${pos.x * 100}%`, top: `${pos.y * 100}%`, width, height, borderRadius: r };
  const pointer = {
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      if (e.button !== 0) return;
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* synthetic pointers */ }
      const b = host.current!.getBoundingClientRect();
      grab.current = { dx: e.clientX - b.left - pos.x * b.width, dy: e.clientY - b.top - pos.y * b.height };
    },
    onPointerMove: (e: PointerEvent) => {
      if (!grab.current) return;
      const b = host.current!.getBoundingClientRect();
      clamp((e.clientX - b.left - grab.current.dx) / b.width, (e.clientY - b.top - grab.current.dy) / b.height);
    },
    onPointerUp: () => { grab.current = null; },
    onPointerCancel: () => { grab.current = null; },
  };
  return (
    <div ref={host} className={cx("lk-shimg lk-lens", className)} style={box(ratio, style)}>
      <img src={src} alt={alt} draggable={false} />
      {imgs && <ShaderCanvas fragment={lensGlsl} images={imgs} paused surfaceRef={surface} uniforms={{ uCenter: [-9999, -9999], uHalf: [1, 1], uRadius: 1, uZoom: 1, uBend: 0, uFringe: 0, uFrost: 0 }} onStatusChange={(s) => setOk(s !== "fallback" && s !== "lost")} />}
      {draggable ? (
        <button type="button" className={cx("lk-lens__handle lk-focusable", !ok && "lk-glass")} style={place} aria-label={`${label}, move with the arrow keys`} onKeyDown={key} {...pointer}>{children}</button>
      ) : (
        <div className={cx("lk-lens__handle", !ok && "lk-glass")} style={place}>{children}</div>
      )}
    </div>
  );
}
