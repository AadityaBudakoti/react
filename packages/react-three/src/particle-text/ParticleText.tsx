import { useEffect, useMemo, useRef, useState, type CSSProperties, type MutableRefObject } from "react";
import { Canvas, invalidate as invalidateAll, useFrame, useThree } from "@react-three/fiber";
import { BufferAttribute, BufferGeometry, Color, ShaderMaterial } from "three";
import { MEDIA, gradientPalettes, type GradientPaletteName, type Tone } from "@aadi-ui/core";
import { useMedia, useReducedMotion, useWebGL, cx } from "@aadi-ui/react";
import { useDisposable } from "../useDisposable";
import { useCssVar, useLatest, useVisible } from "../utils";
import "./particle-text.css";

export interface ParticleTextProps {
  /** The text the particles form (also the accessible text). */
  text: string;
  /** A gradient palette sweeping left to right (default "aurora"), a single tone, or the text colour. */
  colors?: GradientPaletteName | Tone | "text";
  /** CSS font-weight used when sampling the letters. */
  weight?: number;
  /** Canvas height in px. */
  height?: number;
  /** Pointer pushes particles away within this radius (px). 0 disables. */
  repel?: number;
  /** Extra class on the root element. */
  className?: string;
  /** Inline styles for the root element. */
  style?: CSSProperties;
}

interface Sample {
  targets: Float32Array;
  count: number;
  w: number;
  h: number;
  gap: number;
  minX: number;
  maxX: number;
}

/** Rasterise the text off-screen and keep one point per filled grid cell. */
async function sampleText(text: string, w: number, h: number, font: string, weight: number, maxPoints: number): Promise<Sample> {
  // Web fonts load asynchronously: sampling before they arrive gives the fallback font's shape.
  if (document.fonts?.ready) await document.fonts.ready;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  let size = h * 0.62;
  ctx.font = `${weight} ${size}px ${font}`;
  const measured = ctx.measureText(text).width;
  if (measured > w * 0.92) size *= (w * 0.92) / measured; // long text shrinks to fit
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#000";
  ctx.fillText(text, w / 2, h / 2);
  const img = ctx.getImageData(0, 0, w, h).data;

  // Pick a grid step that keeps the count under budget.
  let filled = 0;
  for (let i = 3; i < img.length; i += 16) if (img[i]! > 128) filled++;
  filled *= 4;
  const gap = Math.max(2, Math.ceil(Math.sqrt(filled / maxPoints)));

  const pts: number[] = [];
  let minX = Infinity;
  let maxX = -Infinity;
  const j = gap * 0.35; // small jitter so letters look organic, not like an LED grid
  for (let y = 0; y < h; y += gap) {
    for (let x = 0; x < w; x += gap) {
      if (img[(y * w + x) * 4 + 3]! > 128) {
        const px = x - w / 2 + (Math.random() - 0.5) * j;
        pts.push(px, h / 2 - y + (Math.random() - 0.5) * j, 0);
        if (px < minX) minX = px;
        if (px > maxX) maxX = px;
      }
    }
  }
  return { targets: new Float32Array(pts), count: pts.length / 3, w, h, gap, minX, maxX };
}

/**
 * Text that assembles from particles and scatters away from the pointer.
 * Screen readers get the text itself; without WebGL it renders as normal text.
 */
export function ParticleText({ text, colors = "aurora", weight = 800, height = 260, repel = 70, className, style }: ParticleTextProps) {
  const webgl = useWebGL();
  const wrap = useRef<HTMLDivElement>(null);
  const visible = useVisible(wrap);
  const isPalette = colors in gradientPalettes;
  const single = useCssVar(wrap, colors === "text" ? "--lk-text" : `--lk-${colors}`, "#1d1d1f");
  // Palettes skip their dark base and pale highlight: both vanish against one theme or the other.
  const stops = isPalette ? gradientPalettes[colors as GradientPaletteName].slice(1, 4) : [single];
  const stopsKey = stops.join(",");
  const touch = useMedia(MEDIA.noHover);
  const [sample, setSample] = useState<Sample | null>(null);
  const pointer = useRef<{ x: number; y: number } | null>(null);

  // (Re)sample on text, size or font changes. Debounced so a window drag is not 60 resamples.
  useEffect(() => {
    const el = wrap.current;
    if (!el || !webgl) return;
    let cancelled = false;
    let timer = 0;
    const run = () => {
      const w = Math.round(el.clientWidth);
      if (w < 10) return;
      const font = getComputedStyle(el).fontFamily || "system-ui, sans-serif";
      // Fewer particles on phones/tablets: they have weaker GPUs and no hover anyway.
      const budget = touch ? 2500 : 6000;
      void sampleText(text, w, height, font, weight, budget).then((s) => !cancelled && setSample(s));
    };
    run();
    const ro = new ResizeObserver(() => {
      window.clearTimeout(timer);
      timer = window.setTimeout(run, 150);
    });
    ro.observe(el);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      ro.disconnect();
    };
  }, [text, height, weight, webgl, touch]);

  return (
    <div
      ref={wrap}
      className={cx("lk-ptext", className)}
      style={{ ...style, height }}
      role="img"
      aria-label={text}
      onPointerMove={(e) => {
        if (e.pointerType === "touch") return;
        const r = e.currentTarget.getBoundingClientRect();
        pointer.current = { x: e.clientX - r.left - r.width / 2, y: r.height / 2 - (e.clientY - r.top) };
        invalidateAll(); // the canvas renders on demand; wake it
      }}
      onPointerLeave={() => {
        pointer.current = null;
        invalidateAll();
      }}
    >
      {webgl ? (
        sample && (
          <Canvas
            aria-hidden="true"
            orthographic
            camera={{ zoom: 1, position: [0, 0, 100], near: 0.1, far: 1000 }}
            frameloop={visible ? "demand" : "never"}
            dpr={[1, 2]}
            gl={{ antialias: false, alpha: true, powerPreference: "low-power" }}
          >
            <Particles sample={sample} stops={stopsKey} pointer={pointer} repel={touch ? 0 : repel} />
          </Canvas>
        )
      ) : (
        <span
          className="lk-ptext__fallback"
          aria-hidden="true"
          style={{
            fontWeight: weight,
            color: stops[0],
            backgroundImage: stops.length > 1 ? `linear-gradient(90deg, ${stops.join(", ")})` : undefined,
          }}
        >
          {text}
        </span>
      )}
    </div>
  );
}

const vertex = /* glsl */ `
uniform float uSize;
attribute vec3 aColor;
varying vec3 vColor;
void main() {
  vColor = aColor;
  gl_PointSize = uSize;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const fragment = /* glsl */ `
varying vec3 vColor;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c);
  if (d > 0.5) discard;
  gl_FragColor = vec4(vColor, smoothstep(0.5, 0.3, d));
}`;

function Particles({
  sample,
  stops,
  pointer,
  repel,
}: {
  sample: Sample;
  stops: string;
  pointer: MutableRefObject<{ x: number; y: number } | null>;
  repel: number;
}) {
  const reduced = useReducedMotion();
  const dpr = useThree((s) => s.viewport.dpr);
  const invalidate = useThree((s) => s.invalidate);
  const latestRepel = useLatest(reduced ? 0 : repel);

  const { geometry, pos, vel } = useMemo(() => {
    const n = sample.count;
    const pos = new Float32Array(n * 3);
    const vel = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      if (reduced) {
        pos[i * 3] = sample.targets[i * 3]!;
        pos[i * 3 + 1] = sample.targets[i * 3 + 1]!;
      } else {
        // Start scattered, then gather.
        pos[i * 3] = (Math.random() - 0.5) * sample.w * 1.4;
        pos[i * 3 + 1] = (Math.random() - 0.5) * sample.h * 1.6;
      }
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(pos, 3));
    g.setAttribute("aColor", new BufferAttribute(new Float32Array(n * 3), 3));
    return { geometry: g, pos, vel };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sample]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  const material = useDisposable(
    () =>
      new ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: fragment,
        transparent: true,
        depthWrite: false,
        uniforms: { uSize: { value: 2.4 } },
      }),
    [],
  );
  // Colour each particle by its horizontal position along the palette.
  useEffect(() => {
    const cs = stops.split(",").map((c) => new Color(c));
    const attr = geometry.attributes.aColor as BufferAttribute;
    const tmp = new Color();
    for (let i = 0; i < sample.count; i++) {
      // Sweep across the letters themselves, not the whole canvas.
      const span = Math.max(1, sample.maxX - sample.minX);
      const u = Math.min(0.9999, Math.max(0, (sample.targets[i * 3]! - sample.minX) / span)) * (cs.length - 1);
      const k = Math.floor(u);
      tmp.copy(cs[k]!).lerp(cs[Math.min(k + 1, cs.length - 1)]!, u - k);
      attr.setXYZ(i, tmp.r, tmp.g, tmp.b);
    }
    attr.needsUpdate = true;
    // Dots sized to the sampling grid, so letters read as solid shapes, not noise.
    material.uniforms.uSize!.value = Math.max(1.5, sample.gap * 0.95) * dpr;
    invalidate();
  }, [stops, dpr, material, geometry, sample, invalidate]);

  useFrame((state, dt) => {
    const step = Math.min(dt, 1 / 30);
    const t = sample.targets;
    const p = pointer.current;
    const R = latestRepel.current;
    let moving = false;
    for (let i = 0; i < sample.count; i++) {
      const ix = i * 3;
      const iy = ix + 1;
      let tx = t[ix]!;
      let ty = t[iy]!;
      if (p && R > 0) {
        const dx = pos[ix]! - p.x;
        const dy = pos[iy]! - p.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < R * R) {
          const d = Math.sqrt(d2) || 1;
          const push = (1 - d / R) * R * 0.6;
          tx += (dx / d) * push;
          ty += (dy / d) * push;
        }
      }
      // Spring toward the target (per-axis, same model as the DOM springs).
      let vx = vel[ix]!;
      let vy = vel[iy]!;
      let px = pos[ix]!;
      let py = pos[iy]!;
      vx += ((tx - px) * 90 - vx * 13) * step;
      vy += ((ty - py) * 90 - vy * 13) * step;
      px += vx * step;
      py += vy * step;
      vel[ix] = vx;
      vel[iy] = vy;
      pos[ix] = px;
      pos[iy] = py;
      if (!moving && (Math.abs(vx) > 0.05 || Math.abs(vy) > 0.05 || Math.abs(tx - px) > 0.05)) moving = true;
    }
    geometry.attributes.position!.needsUpdate = true;
    // Stop rendering once everything is still; pointer moves wake it again.
    if (moving) state.invalidate();
  });

  return <points geometry={geometry} material={material} />;
}
