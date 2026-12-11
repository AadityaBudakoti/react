import { useEffect, useMemo, useRef, useState, type HTMLAttributes, type ReactNode } from "react";
import { gradientPalettes, paletteToCssFallback, type GradientColors, type GradientPaletteName } from "@aadi-ui/core";
import { GradientRenderer, type GradientStatus } from "@aadi-ui/three";
import { useReducedMotion, useWebGL } from "@aadi-ui/react";

import "./gradient-hero.css";

export interface GradientHeroProps extends HTMLAttributes<HTMLElement> {
  /** A named palette, or five hex colours (base first). */
  palette?: GradientPaletteName | GradientColors;
  /** 1 = default drift speed. */
  speed?: number;
  /** 0–1. Light grain hides banding on 8-bit and cheap panels. */
  grain?: number;
  /**
   * Darkens the bottom of the hero so white text stays readable over any frame.
   * Animated backgrounds cannot guarantee contrast on their own.
   */
  scrim?: boolean;
  /** Reported for analytics/debugging: "running" | "paused" | "static" | "lost" | "fallback". */
  onStatusChange?: (status: GradientStatus | "fallback") => void;
  /** Content laid over the gradient. */
  children?: ReactNode;
}

/**
 * Full-bleed animated gradient section. WebGL when available; a matching
 * CSS gradient underneath is shown first, on failure, and on context loss,
 * so the hero never flashes black or white.
 */
export function GradientHero({
  palette = "aurora",
  speed = 1,
  grain = 0.15,
  scrim = true,
  onStatusChange,
  className,
  children,
  style,
  ...rest
}: GradientHeroProps) {
  const colors: GradientColors = typeof palette === "string" ? gradientPalettes[palette] : palette;
  const colorsKey = colors.join(",");
  const fallbackCss = useMemo(() => paletteToCssFallback(colors), [colorsKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const webgl = useWebGL();
  const reduced = useReducedMotion();
  const layerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<GradientRenderer | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const statusCb = useRef(onStatusChange);
  statusCb.current = onStatusChange;

  // Create / destroy the renderer. Only re-created when WebGL availability changes;
  // everything else is pushed into the live renderer below.
  // The canvas is created here, not in JSX: dispose() force-loses its context, and a
  // canvas whose context was lost cannot get a new one (this breaks React StrictMode
  // remounts and route changes if the same <canvas> element is reused).
  useEffect(() => {
    setReady(false);
    setFailed(false);
    const layer = layerRef.current;
    if (!webgl || !layer) {
      statusCb.current?.("fallback");
      return;
    }
    const canvas = document.createElement("canvas");
    canvas.className = "lk-hero__canvas";
    canvas.setAttribute("aria-hidden", "true");
    const onRestored = () => setReady(true);
    canvas.addEventListener("webglcontextrestored", onRestored);
    layer.appendChild(canvas);
    const r = GradientRenderer.create(canvas, {
      colors,
      speed,
      grain,
      animate: !reduced,
      onFirstFrame: () => setReady(true),
      onStatusChange: (s) => {
        if (s === "lost") setReady(false);
        statusCb.current?.(s);
      },
    });
    if (!r) {
      canvas.remove();
      setFailed(true);
      statusCb.current?.("fallback");
      return;
    }
    rendererRef.current = r;
    return () => {
      r.dispose();
      canvas.removeEventListener("webglcontextrestored", onRestored);
      canvas.remove();
      rendererRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [webgl]);

  useEffect(() => rendererRef.current?.setColors(colors), [colorsKey]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => rendererRef.current?.setSpeed(speed), [speed]);
  useEffect(() => rendererRef.current?.setGrain(grain), [grain]);
  useEffect(() => rendererRef.current?.setAnimate(!reduced), [reduced]);

  return (
    <section
      className={["lk-hero", className].filter(Boolean).join(" ")}
      data-ready={ready || undefined}
      data-fallback={!webgl || failed || undefined}
      style={style}
      {...rest}
    >
      <div className="lk-hero__fallback" style={{ background: fallbackCss }} aria-hidden="true" />
      <div ref={layerRef} className="lk-hero__layer" aria-hidden="true" />
      {scrim && <div className="lk-hero__scrim" aria-hidden="true" />}
      <div className="lk-hero__content">{children}</div>
    </section>
  );
}
