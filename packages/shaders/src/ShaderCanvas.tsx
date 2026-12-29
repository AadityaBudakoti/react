import { useEffect, useRef, useState, type CSSProperties, type MutableRefObject, type ReactNode } from "react";
import { gradientPalettes, hexToRgb01, type GradientColors, type GradientPaletteName } from "@aadi-ui/core";
import { useReducedMotion, useWebGL } from "@aadi-ui/react";
import { ShaderSurface, type ShaderImage, type ShaderStatus, type Uniforms } from "./engine";
import "./shaders.css";

export type ShaderPalette = GradientPaletteName | GradientColors;
export const colorsOf = (p: ShaderPalette): GradientColors => (typeof p === "string" ? gradientPalettes[p] : p);
export const flatColors = (c: GradientColors) => c.flatMap((h) => hexToRgb01(h));
export const cx = (...p: (string | false | null | undefined)[]) => p.filter(Boolean).join(" ");

export interface ShaderCanvasProps {
  /** Fragment body: `void main()` writing `gl_FragColor`. Time, size, pointer, colours, noise and image helpers are in scope. */
  fragment: string;
  /** Your own uniforms by name: numbers, or arrays for vectors. */
  uniforms?: Uniforms;
  /** Named palette or five hex colours, as `uColors[5]` and `ramp(t)`. Default "aurora". */
  palette?: ShaderPalette;
  /** Loaded images, as uImage0…uImage3. */
  images?: ShaderImage[];
  /** Time multiplier. Default 1. */
  speed?: number;
  /** Hold the current frame. It also holds by itself off screen, in a hidden tab and with Reduce Motion. */
  paused?: boolean;
  /** Feed pointer position to the shader (`uPointer`, `uHover`). Default false. */
  interactive?: boolean;
  /** Shown until the first frame, and instead of the shader without WebGL. */
  fallback?: ReactNode;
  /** Reports "running", "paused", "static", "lost" or "fallback". */
  onStatusChange?: (s: ShaderStatus | "fallback") => void;
  /** The live surface, for changing uniforms every frame without re-rendering. */
  surfaceRef?: MutableRefObject<ShaderSurface | null>;
  /** Content laid over the shader. */
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

/** Runs your own fragment shader with the kit's plumbing: shared context, sizing, pausing, pointer and fallback. */
export function ShaderCanvas({ fragment, uniforms, palette = "aurora", images, speed = 1, paused = false, interactive = false, fallback, onStatusChange, surfaceRef, children, className, style }: ShaderCanvasProps) {
  const host = useRef<HTMLDivElement>(null);
  const own = useRef<ShaderSurface | null>(null);
  const webgl = useWebGL();
  const reduced = useReducedMotion();
  const [ready, setReady] = useState(false);
  const cb = useRef(onStatusChange);
  cb.current = onStatusChange;
  const colors = colorsOf(palette).join();
  const values = JSON.stringify(uniforms ?? {}, (_, v: unknown) => (v instanceof Float32Array ? Array.from(v) : v));
  const animate = !reduced && !paused;
  const latest = useRef({ colors, values, speed, animate, images });
  latest.current = { colors, values, speed, animate, images };
  const imageKey = images ? images.length : -1;

  useEffect(() => {
    const layer = host.current;
    if (!webgl || !layer || imageKey === 0) { cb.current?.("fallback"); return; }
    const canvas = document.createElement("canvas");
    canvas.className = "lk-shader__canvas";
    canvas.setAttribute("aria-hidden", "true");
    layer.prepend(canvas);
    const l = latest.current;
    const s = ShaderSurface.create(canvas, {
      fragment,
      uniforms: { uColors: flatColors(l.colors.split(",") as unknown as GradientColors), ...(JSON.parse(l.values) as Uniforms) },
      images: l.images,
      animate: l.animate,
      speed: l.speed,
      onFirstFrame: () => setReady(true),
      onStatusChange: (st) => { if (st === "lost") setReady(false); cb.current?.(st); },
    });
    if (!s) { canvas.remove(); cb.current?.("fallback"); return; }
    own.current = s;
    if (surfaceRef) surfaceRef.current = s;
    return () => {
      s.destroy();
      canvas.remove();
      own.current = null;
      if (surfaceRef) surfaceRef.current = null;
      setReady(false);
    };
    // Everything else is pushed into the live surface below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [webgl, fragment, imageKey]);

  useEffect(() => own.current?.set({ uColors: flatColors(colors.split(",") as unknown as GradientColors) }), [colors]);
  useEffect(() => own.current?.set(JSON.parse(values) as Uniforms), [values]);
  useEffect(() => own.current?.setSpeed(speed), [speed]);
  useEffect(() => own.current?.setAnimate(animate), [animate]);
  const firstImages = useRef(images);
  useEffect(() => {
    if (images && images !== firstImages.current && own.current && !own.current.setImages(images)) setReady(false);
    firstImages.current = images;
  }, [images]);

  // The pointer eases toward its target, so light and blobs trail the cursor instead of snapping.
  useEffect(() => {
    const el = host.current;
    if (!interactive || !el || !webgl) return;
    let raf = 0;
    const to = { x: 0.5, y: 0.5, h: 0 };
    const at = { x: 0.5, y: 0.5, h: 0 };
    const tick = () => {
      raf = 0;
      let left = 0;
      for (const k of ["x", "y", "h"] as const) { at[k] += (to[k] - at[k]) * (reduced ? 1 : 0.14); left += Math.abs(to[k] - at[k]); }
      own.current?.set({ uPointer: [at.x, at.y], uHover: at.h });
      if (left > 0.002) raf = requestAnimationFrame(tick);
    };
    const go = () => { raf ||= requestAnimationFrame(tick); };
    const move = (e: globalThis.PointerEvent) => {
      const r = el.getBoundingClientRect();
      to.x = (e.clientX - r.left) / r.width;
      to.y = 1 - (e.clientY - r.top) / r.height;
      if (to.h === 0) { at.x = to.x; at.y = to.y; }
      to.h = 1;
      go();
    };
    const leave = () => { to.h = 0; go(); };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    el.addEventListener("pointercancel", leave);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
      el.removeEventListener("pointercancel", leave);
    };
  }, [interactive, webgl, reduced]);

  return (
    <div ref={host} className={cx("lk-shader", className)} data-ready={ready || undefined} style={style}>
      {fallback && <div className="lk-shader__fallback" aria-hidden="true">{fallback}</div>}
      {children != null && <div className="lk-shader__content">{children}</div>}
    </div>
  );
}

/** Loads images for shaders. Null until all are ready; stays null if one fails or the browser refuses it. */
export function useShaderImages(srcs: string[]): HTMLImageElement[] | null {
  const key = srcs.join("\n");
  const [out, setOut] = useState<{ key: string; imgs: HTMLImageElement[] } | null>(null);
  useEffect(() => {
    let on = true;
    Promise.all(
      key.split("\n").map(
        (src) =>
          new Promise<HTMLImageElement>((ok, no) => {
            const i = new Image();
            if (/^https?:/.test(src) && !src.startsWith(location.origin)) i.crossOrigin = "anonymous";
            i.onload = () => ok(i);
            i.onerror = no;
            i.src = src;
          }),
      ),
    ).then((imgs) => on && setOut({ key, imgs }), () => {});
    return () => { on = false; };
  }, [key]);
  return out?.key === key ? out.imgs : null;
}
