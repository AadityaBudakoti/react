import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { CanvasTexture, DoubleSide, InstancedMesh, MeshBasicMaterial, Object3D, PlaneGeometry, SRGBColorSpace, type Texture } from "three";
import { AnimatePresence, motion } from "motion/react";
import { cappedDpr } from "@aadi-ui/core";
import { cx, useReducedMotion, useWebGL } from "@aadi-ui/react";
import { PixelPerspective, isLowPower } from "./shared";
import "./showpieces.css";

export interface ReactionBurst3DProps {
  /** Change this value to fire a burst (a counter or timestamp). 0 does nothing. */
  trigger: number;
  /** The reaction glyph. A system emoji like "❤️" or "🔥". */
  emoji?: string;
  /** Origin (px, relative to the positioned parent). Default: centre. */
  x?: number;
  /** Origin y in px within the canvas. */
  y?: number;
  /** Particles per burst. Defaults to 28 (16 on phones / low-power devices). */
  count?: number;
  /** Max distance particles travel (px). */
  spread?: number;
  /** Extra class on the root element. */
  className?: string;
}

interface Shot {
  id: number;
  emoji: string;
  x?: number;
  y?: number;
  born: number;
}

const LIFE = 1.5;
/** The canvas overhangs its box by this much on every side (see .lk-rb3__canvas), so glyphs can fly past the edges. */
const PAD = 120;
const texCache = new Map<string, Texture>();
function emojiTexture(emoji: string): Texture {
  const hit = texCache.get(emoji);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d")!;
  ctx.font = `100px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",system-ui,sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(emoji, 64, 70);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  texCache.set(emoji, t);
  return t;
}

/**
 * A reaction that bursts out of a point in 3D: glyphs fly toward you, tumble,
 * fall with gravity and shrink away, plus one large glyph that pops and floats up.
 * Pointer-transparent and hidden from screen readers (announce the reaction
 * yourself). Reduced motion: one glyph fades in and out. No WebGL: a 2D version.
 * The WebGL canvas only exists while bursts are playing.
 */
export function ReactionBurst3D({ trigger, emoji = "❤️", x, y, count, spread = 160, className }: ReactionBurst3DProps) {
  const webgl = useWebGL();
  const reduced = useReducedMotion();
  const [shots, setShots] = useState<Shot[]>([]);
  const [lost, setLost] = useState(false);
  const n = count ?? (isLowPower() ? 16 : 28);

  useEffect(() => {
    if (!trigger) return;
    const s: Shot = { id: trigger, emoji, x, y, born: performance.now() };
    setShots((prev) => [...prev.slice(-3), s]);
    const t = window.setTimeout(() => setShots((prev) => prev.filter((p) => p.id !== s.id)), LIFE * 1000 + 150);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trigger]);

  const mode = reduced ? "reduced" : webgl && !lost ? "3d" : "2d";
  return (
    <span className={cx("lk-rb3", className)} aria-hidden="true" data-mode={mode}>
      {mode === "3d" && shots.length > 0 && (
        <Canvas
          className="lk-rb3__canvas"
          dpr={[1, cappedDpr(2)]}
          gl={{ alpha: true, antialias: true, premultipliedAlpha: true }}
          onCreated={({ gl }) => {
            gl.setClearColor(0x000000, 0);
            gl.domElement.addEventListener("webglcontextlost", (e) => {
              e.preventDefault();
              setLost(true);
            });
          }}
          style={{ pointerEvents: "none" }}
        >
          <PixelPerspective fov={40} />
          {shots.map((s) => (
            <Burst key={s.id} shot={s} count={n} spread={spread} />
          ))}
        </Canvas>
      )}
      {mode !== "3d" && (
        <AnimatePresence>
          {shots.map((s) => (
            <Fallback key={s.id} shot={s} reduced={mode === "reduced"} count={Math.min(10, n)} spread={spread} />
          ))}
        </AnimatePresence>
      )}
    </span>
  );
}

function Burst({ shot, count, spread }: { shot: Shot; count: number; spread: number }) {
  const mesh = useRef<InstancedMesh>(null);
  const dummy = useMemo(() => new Object3D(), []);
  const geom = useMemo(() => new PlaneGeometry(1, 1), []);
  const mat = useMemo(() => new MeshBasicMaterial({ map: emojiTexture(shot.emoji), transparent: true, side: DoubleSide, depthWrite: false, alphaTest: 0.02 }), [shot.emoji]);
  useEffect(
    () => () => {
      geom.dispose();
      mat.dispose();
    },
    [geom, mat],
  );
  // Particle 0 is the hero glyph; the rest fly out.
  const parts = useMemo(() => {
    const rnd = mulberry(shot.id);
    return Array.from({ length: count + 1 }, (_, i) => {
      if (i === 0) return { vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, rz: (rnd() - 0.5) * 0.6, size: 92, delay: 0 };
      const a = rnd() * Math.PI * 2;
      const up = 0.55 + rnd() * 0.7; // most go up and out
      const sp = spread * (1.6 + rnd() * 1.6);
      return {
        vx: Math.cos(a) * sp * 0.9,
        vy: Math.abs(Math.sin(a)) * sp * up + sp * 0.6,
        vz: (rnd() * 0.9 + 0.2) * sp * 1.1, // toward the viewer: grows with depth
        rx: (rnd() - 0.5) * 9,
        ry: (rnd() - 0.5) * 9,
        rz: (rnd() - 0.5) * 6,
        size: 18 + rnd() * 22,
        delay: rnd() * 0.08,
      };
    });
  }, [shot.id, count, spread]);

  useFrame(({ size, camera }) => {
    const m = mesh.current;
    const D = camera.position.z;
    // Keep the on-screen path while z changes: undo perspective drift, keep the growth.
    const place = (x: number, y: number, z: number) => dummy.position.set((x * (D - z)) / D, (y * (D - z)) / D, z);
    if (!m) return;
    const t = (performance.now() - shot.born) / 1000;
    const ox = shot.x == null ? 0 : shot.x + PAD - size.width / 2;
    const oy = shot.y == null ? 0 : size.height / 2 - (shot.y + PAD);
    parts.forEach((p, i) => {
      const tt = Math.max(0, t - p.delay);
      const life = tt / LIFE;
      if (i === 0) {
        // Pop (overshoot), hold, float up and shrink away.
        const pop = tt < 0.18 ? easeOutBack(tt / 0.18) : 1;
        const out = life > 0.55 ? 1 - (life - 0.55) / 0.45 : 1;
        const s = Math.max(0, p.size * pop * out);
        place(ox, oy + Math.max(0, tt - 0.35) * 70, 40);
        dummy.rotation.set(0, Math.sin(tt * 6) * 0.25, p.rz * Math.min(1, tt * 4));
        dummy.scale.set(s, s, s);
      } else {
        const g = 900; // gravity px/s²
        const drag = Math.exp(-tt * 1.6);
        const k = (1 - drag) / 1.6;
        place(ox + p.vx * k, oy + p.vy * k - 0.5 * g * tt * tt * 0.55, p.vz * k);
        dummy.rotation.set(p.rx * tt, p.ry * tt, p.rz * tt);
        const grow = Math.min(1, tt / 0.12);
        const fade = life > 0.6 ? Math.max(0, 1 - (life - 0.6) / 0.4) : 1;
        const s = p.size * grow * fade;
        dummy.scale.set(s, s, s);
      }
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={mesh} args={[geom, mat, count + 1]} frustumCulled={false} />;
}

function Fallback({ shot, reduced, count, spread }: { shot: Shot; reduced: boolean; count: number; spread: number }) {
  const pos = { left: shot.x ?? "50%", top: shot.y ?? "50%" };
  const rnd = mulberry(shot.id);
  if (reduced)
    return (
      <motion.span className="lk-rb3__glyph lk-rb3__glyph--hero" style={pos} initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 1, 0] }} transition={{ duration: 0.9, times: [0, 0.2, 0.7, 1] }}>
        {shot.emoji}
      </motion.span>
    );
  return (
    <>
      <motion.span className="lk-rb3__glyph lk-rb3__glyph--hero" style={pos} initial={{ scale: 0.2, opacity: 0 }} animate={{ scale: [0.2, 1.25, 1, 0.6], opacity: [0, 1, 1, 0], y: [0, 0, -10, -60] }} transition={{ duration: 1.2, times: [0, 0.2, 0.5, 1] }}>
        {shot.emoji}
      </motion.span>
      {Array.from({ length: count }, (_, i) => {
        const a = (i / count) * Math.PI * 2 + rnd();
        const r = spread * (0.45 + rnd() * 0.4);
        return (
          <motion.span
            key={i}
            className="lk-rb3__glyph"
            style={pos}
            initial={{ x: 0, y: 0, scale: 0.3, opacity: 1, rotate: 0 }}
            animate={{ x: Math.cos(a) * r, y: [0, Math.sin(a) * r - 30, Math.sin(a) * r + 40], scale: [0.3, 1, 0.4], opacity: [1, 1, 0], rotate: (rnd() - 0.5) * 120 }}
            transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
          >
            {shot.emoji}
          </motion.span>
        );
      })}
    </>
  );
}

function easeOutBack(x: number) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}
/** Small seeded PRNG so a burst looks the same on every re-render. */
function mulberry(seed: number) {
  let a = Math.floor(seed * 9301 + 49297) | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
