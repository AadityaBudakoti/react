import { useEffect, useMemo, useRef, useState, type MutableRefObject, type ReactNode } from "react";
import { Canvas, invalidate as invalidateAll, useFrame, useThree } from "@react-three/fiber";
import { CircleGeometry, Color, CylinderGeometry, ExtrudeGeometry, InstancedMesh, MeshBasicMaterial, Object3D, Shape, type Group, type Mesh } from "three";
import { cappedDpr, stepSpring, type SpringState } from "@aadi-ui/core";
import { cx, useIsoLayoutEffect, useReducedMotion, useWebGL } from "@aadi-ui/react";
import { useVisible } from "../utils";
import { PixelPerspective, StudioEnvironment, isLowPower, useTextures } from "./shared";
import "./dating3d.css";

const onLost = (set: (v: boolean) => void) => ({ gl }: { gl: { domElement: HTMLCanvasElement } }) => {
  gl.domElement.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    set(true);
  });
};

/* ================================================================== glyph shapes (unit size ≈ 1) */

export type DiscGlyph = "heart" | "star" | "close" | "bolt" | "undo" | "rose" | "chat";

function heartShape() {
  const s = new Shape();
  s.moveTo(0, -0.42);
  s.bezierCurveTo(-0.15, -0.3, -0.5, -0.08, -0.5, 0.17);
  s.bezierCurveTo(-0.5, 0.4, -0.25, 0.5, 0, 0.3);
  s.bezierCurveTo(0.25, 0.5, 0.5, 0.4, 0.5, 0.17);
  s.bezierCurveTo(0.5, -0.08, 0.15, -0.3, 0, -0.42);
  return [s];
}
function starShape() {
  const s = new Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.22 : 0.5;
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r - 0.03;
    if (i) s.lineTo(x, y);
    else s.moveTo(x, y);
  }
  s.closePath();
  return [s];
}
function barShape(len: number, w: number, angle: number) {
  const s = new Shape();
  const c = Math.cos(angle);
  const sn = Math.sin(angle);
  const pts: [number, number][] = [
    [-len / 2, -w / 2],
    [len / 2, -w / 2],
    [len / 2, w / 2],
    [-len / 2, w / 2],
  ];
  pts.forEach(([x, y], i) => {
    const X = x * c - y * sn;
    const Y = x * sn + y * c;
    if (i) s.lineTo(X, Y);
    else s.moveTo(X, Y);
  });
  s.closePath();
  return s;
}
function boltShape() {
  const s = new Shape();
  const p: [number, number][] = [
    [0.08, 0.5],
    [-0.32, -0.04],
    [-0.02, -0.04],
    [-0.1, -0.5],
    [0.32, 0.08],
    [0.02, 0.08],
  ];
  p.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  return [s];
}
function undoShape() {
  const s = new Shape();
  // a thick arc with an arrow head
  const R = 0.32;
  const r = 0.19;
  s.absarc(0.05, -0.02, R, Math.PI * 0.95, -Math.PI * 0.55, true);
  s.absarc(0.05, -0.02, r, -Math.PI * 0.55, Math.PI * 0.95, false);
  s.closePath();
  const h = new Shape();
  h.moveTo(-0.48, 0.0);
  h.lineTo(-0.12, 0.04);
  h.lineTo(-0.33, 0.3);
  h.closePath();
  return [s, h];
}
function chatShape() {
  const s = new Shape();
  s.moveTo(-0.45, 0.3);
  s.quadraticCurveTo(-0.45, 0.42, -0.33, 0.42);
  s.lineTo(0.33, 0.42);
  s.quadraticCurveTo(0.45, 0.42, 0.45, 0.3);
  s.lineTo(0.45, -0.12);
  s.quadraticCurveTo(0.45, -0.24, 0.33, -0.24);
  s.lineTo(-0.1, -0.24);
  s.lineTo(-0.3, -0.42);
  s.lineTo(-0.27, -0.24);
  s.lineTo(-0.33, -0.24);
  s.quadraticCurveTo(-0.45, -0.24, -0.45, -0.12);
  s.closePath();
  return [s];
}
function glyphShapes(g: DiscGlyph): Shape[] {
  if (g === "heart" || g === "rose") return heartShape();
  if (g === "star") return starShape();
  if (g === "close") return [barShape(0.9, 0.2, Math.PI / 4), barShape(0.9, 0.2, -Math.PI / 4)];
  if (g === "bolt") return boltShape();
  if (g === "undo") return undoShape();
  return chatShape();
}

/* ================================================================== action discs */

export interface Disc {
  /** Matches `data-kind` on a button inside `children`. */
  id: string;
  glyph: DiscGlyph;
  /** Glyph colour; for `filled` discs, the disc colour. */
  color: string;
  /** Coloured disc with a white glyph (the main action). */
  filled?: boolean;
}

export interface ActionDiscs3DProps {
  /** One disc per action button: kind and colour. */
  discs: Disc[];
  /** The real buttons (e.g. an ActionRow). Discs sit under the elements whose `data-kind` matches. */
  children: ReactNode;
  /** Extra class on the root element. */
  className?: string;
}

interface DiscLayout {
  w: number;
  h: number;
  items: { id: string; x: number; y: number; r: number }[];
}

/**
 * Raised ceramic discs with embossed glyphs under your own buttons: they lift a
 * little on hover and sink when pressed, with a soft shadow. The buttons stay DOM
 * (focus, names, counts, locks), so the row works the same without WebGL, where
 * the buttons' own CSS discs show instead.
 */
export function ActionDiscs3D({ discs, children, className }: ActionDiscs3DProps) {
  const webgl = useWebGL();
  const reduced = useReducedMotion();
  const wrap = useRef<HTMLDivElement>(null);
  const visible = useVisible(wrap);
  const [lost, setLost] = useState(false);
  const [layout, setLayout] = useState<DiscLayout | null>(null);
  const [ready, setReady] = useState(false);
  const state = useRef<Record<string, { hover: boolean; down: boolean; pulse: number }>>({});
  const use3d = webgl && !lost;
  useIsoLayoutEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const m = () => {
      const r = el.getBoundingClientRect();
      const items = discs
        .map((d) => {
          const b = el.querySelector<HTMLElement>(`[data-kind="${d.id}"]`);
          if (!b) return null;
          const q = b.getBoundingClientRect();
          return { id: d.id, x: q.left - r.left + q.width / 2 - r.width / 2, y: r.height / 2 - (q.top - r.top + q.height / 2), r: q.width / 2 };
        })
        .filter(Boolean) as DiscLayout["items"];
      setLayout({ w: r.width, h: r.height, items });
    };
    m();
    const ro = new ResizeObserver(m);
    ro.observe(el);
    return () => ro.disconnect();
  }, [discs]);
  const kindOf = (t: EventTarget | null) => (t as HTMLElement | null)?.closest?.("[data-kind]")?.getAttribute("data-kind") ?? null;
  const set = (id: string | null, k: "hover" | "down", v: boolean) => {
    if (!id) return;
    const s = (state.current[id] ??= { hover: false, down: false, pulse: 0 });
    s[k] = v;
    if (k === "down" && !v) s.pulse++;
    invalidateAll();
  };
  return (
    <div
      ref={wrap}
      className={cx("lk-discs", className)}
      data-mode={use3d && ready ? "3d" : "fallback"}
      onPointerOver={(e) => e.pointerType === "mouse" && set(kindOf(e.target), "hover", true)}
      onPointerOut={(e) => set(kindOf(e.target), "hover", false)}
      onPointerDown={(e) => set(kindOf(e.target), "down", true)}
      onPointerUp={(e) => set(kindOf(e.target), "down", false)}
      onPointerCancel={(e) => set(kindOf(e.target), "down", false)}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && set(kindOf(e.target), "down", true)}
      onKeyUp={(e) => (e.key === "Enter" || e.key === " ") && set(kindOf(e.target), "down", false)}
    >
      {use3d && layout && (
        <Canvas className="lk-discs__canvas" aria-hidden="true" dpr={[1, cappedDpr(isLowPower() ? 1.5 : 2)]} gl={{ antialias: true, alpha: true }} frameloop={visible ? "demand" : "never"} onCreated={onLost(setLost)}>
          <PixelPerspective fov={24} />
          <StudioEnvironment intensity={0.9} />
          <ambientLight intensity={0.55} />
          <directionalLight position={[-150, 260, 400]} intensity={1.4} />
          {layout.items.map((it) => {
            const d = discs.find((x) => x.id === it.id)!;
            return <DiscMesh key={it.id} disc={d} x={it.x} y={it.y} r={it.r} state={state} reduced={reduced} onReady={() => setReady(true)} />;
          })}
        </Canvas>
      )}
      <div className="lk-discs__dom">{children}</div>
    </div>
  );
}

function DiscMesh({ disc, x, y, r, state, reduced, onReady }: { disc: Disc; x: number; y: number; r: number; state: MutableRefObject<Record<string, { hover: boolean; down: boolean; pulse: number }>>; reduced: boolean; onReady: () => void }) {
  const invalidate = useThree((s) => s.invalidate);
  const g = useRef<Group>(null);
  const glyph = useRef<Mesh>(null);
  const R = r - 1;
  const T = Math.max(6, R * 0.32);
  const body = useMemo(() => new CylinderGeometry(R, R * 0.96, T, 64, 1), [R, T]);
  const top = useMemo(() => new CircleGeometry(R * 0.985, 64), [R]);
  const gs = R * (disc.id === "pass" || disc.glyph === "close" ? 0.62 : 0.9);
  const glyphGeo = useMemo(() => {
    const geo = new ExtrudeGeometry(glyphShapes(disc.glyph), { depth: 0.08, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 4, curveSegments: 24 });
    geo.center();
    return geo;
  }, [disc.glyph]);
  useEffect(() => () => (body.dispose(), top.dispose(), glyphGeo.dispose()), [body, top, glyphGeo]);
  const lift = useRef<SpringState>({ value: 0, velocity: 0 });
  const pop = useRef<SpringState>({ value: 1, velocity: 0 });
  const lastPulse = useRef(0);
  const first = useRef(true);
  const base = disc.filled ? disc.color : "#ffffff";
  const glyphColor = disc.filled ? "#ffffff" : disc.color;
  useFrame((_, dt) => {
    if (first.current) {
      first.current = false;
      onReady();
    }
    const s = state.current[disc.id];
    const target = s?.down ? -T * 0.45 : s?.hover ? T * 0.35 : 0;
    if (s && s.pulse !== lastPulse.current) {
      lastPulse.current = s.pulse;
      if (!reduced) pop.current.velocity = 7;
    }
    let m = false;
    if (reduced) {
      lift.current.value = target;
    } else {
      m = stepSpring(lift.current, target, { stiffness: 520, damping: 28, mass: 1 }, dt) || m;
      m = stepSpring(pop.current, 1, { stiffness: 380, damping: 14, mass: 1 }, dt) || m;
    }
    if (g.current) g.current.position.z = lift.current.value;
    if (glyph.current) glyph.current.scale.setScalar(gs * pop.current.value);
    if (m) invalidate();
  });
  return (
    <group ref={g} position={[x, y, 0]}>
      <mesh geometry={body} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -T / 2]}>
        <meshPhysicalMaterial color={base} roughness={0.35} clearcoat={0.8} clearcoatRoughness={0.25} />
      </mesh>
      <mesh geometry={top} position={[0, 0, 0.2]}>
        <meshPhysicalMaterial color={base} roughness={0.28} clearcoat={1} clearcoatRoughness={0.15} />
      </mesh>
      <mesh ref={glyph} geometry={glyphGeo} position={[0, 0, 0.6]} scale={gs}>
        <meshPhysicalMaterial color={glyphColor} roughness={0.25} clearcoat={0.6} emissive={new Color(glyphColor)} emissiveIntensity={disc.filled ? 0.25 : 0.12} />
      </mesh>
    </group>
  );
}

/* ================================================================== match burst */

export interface MatchBurst3DProps {
  /** Your photo and theirs. */
  a: string;
  /** Second person's photo URL. */
  b: string;
  /** Change to replay. */
  trigger?: number;
  /** Canvas size in px. */
  size?: number;
  /** Any CSS colour for the hearts. */
  heartColor?: string;
  /** Extra class on the root element. */
  className?: string;
}

const N_HEARTS = 26;

/**
 * Two photos as glossy medallions fly in from the sides, kiss in the middle, and a
 * spray of little 3D hearts bursts up and falls away. Decorative (aria-hidden): put
 * the words (“It's a match”) in the DOM next to it. Reduced motion or no WebGL: the
 * two photos side by side.
 */
export function MatchBurst3D({ a, b, trigger = 0, size = 280, heartColor = "#ff375f", className }: MatchBurst3DProps) {
  const webgl = useWebGL();
  const reduced = useReducedMotion();
  const wrap = useRef<HTMLDivElement>(null);
  const visible = useVisible(wrap);
  const [lost, setLost] = useState(false);
  const use3d = webgl && !lost && !reduced;
  return (
    <div ref={wrap} className={cx("lk-mburst", className)} style={{ width: size, height: size * 0.62 }} data-mode={use3d ? "3d" : "fallback"} aria-hidden="true">
      {use3d ? (
        <Canvas className="lk-mburst__canvas" dpr={[1, cappedDpr(2)]} gl={{ antialias: true, alpha: true }} frameloop={visible ? "demand" : "never"} onCreated={onLost(setLost)}>
          <PixelPerspective fov={30} />
          <StudioEnvironment intensity={0.8} />
          <ambientLight intensity={0.7} />
          <directionalLight position={[0, 200, 400]} intensity={1.1} />
          <Burst a={a} b={b} trigger={trigger} size={size} color={heartColor} />
        </Canvas>
      ) : (
        <div className="lk-mburst__flat">
          <img src={a} alt="" />
          <img src={b} alt="" />
        </div>
      )}
    </div>
  );
}

function Burst({ a, b, trigger, size, color }: { a: string; b: string; trigger: number; size: number; color: string }) {
  const tex = useTextures([a, b]);
  const R = size * 0.2;
  const disc = useMemo(() => new CircleGeometry(R, 64), [R]);
  const rim = useMemo(() => new CylinderGeometry(R * 1.06, R * 1.06, R * 0.14, 64), [R]);
  const heart = useMemo(() => {
    const g = new ExtrudeGeometry(heartShape(), { depth: 0.25, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.06, bevelSegments: 3, curveSegments: 16 });
    g.center();
    return g;
  }, []);
  const mats = useMemo(() => (tex ? tex.map((t) => new MeshBasicMaterial({ map: t, toneMapped: false })) : null), [tex]);
  useEffect(() => () => (disc.dispose(), rim.dispose(), heart.dispose()), [disc, rim, heart]);
  useEffect(() => () => mats?.forEach((m) => m.dispose()), [mats]);
  const L = useRef<Group>(null);
  const Rg = useRef<Group>(null);
  const inst = useRef<InstancedMesh>(null);
  const t0 = useRef(performance.now());
  const parts = useMemo(
    () =>
      Array.from({ length: N_HEARTS }, (_, i) => {
        const ang = Math.PI * (0.15 + 0.7 * ((i * 0.618) % 1));
        const sp = size * (0.9 + ((i * 0.37) % 1) * 0.9);
        return { vx: Math.cos(ang) * sp * (i % 2 ? 1 : -1) * 0.6, vy: Math.sin(ang) * sp, vz: ((i * 0.13) % 1) * 160 - 40, s: 10 + ((i * 0.71) % 1) * 14, spin: ((i * 0.29) % 1) * 6 - 3 };
      }),
    [size],
  );
  const invalidate = useThree((st) => st.invalidate);
  useEffect(() => {
    t0.current = performance.now();
    invalidate();
  }, [trigger, invalidate]);
  useEffect(() => {
    if (mats) invalidate();
  }, [mats, invalidate]);
  const dummy = useMemo(() => new Object3D(), []);
  useFrame(() => {
    const t = (performance.now() - t0.current) / 1000;
    if (t < 3) invalidate(); // only animate for the length of the burst
    const k = Math.min(1, t / 0.7);
    const e = 1 - Math.pow(1 - k, 3);
    const over = Math.sin(Math.min(1, k) * Math.PI) * 0.12;
    const gap = R * 1.05;
    if (L.current) {
      L.current.position.set(-size * 0.9 + (size * 0.9 - gap) * e, 0, 0);
      L.current.rotation.set(0, (1 - e) * 0.9, -0.12 * (1 - e) + over * 0.3);
    }
    if (Rg.current) {
      Rg.current.position.set(size * 0.9 - (size * 0.9 - gap) * e, 0, 0);
      Rg.current.rotation.set(0, -(1 - e) * 0.9, 0.12 * (1 - e) - over * 0.3);
    }
    const im = inst.current;
    if (im) {
      const tb = t - 0.62;
      parts.forEach((p, i) => {
        if (tb <= 0 || tb > 2.2) {
          dummy.scale.setScalar(0.0001);
        } else {
          dummy.position.set(p.vx * tb, R * 0.2 + p.vy * tb - 0.5 * 900 * tb * tb, 60 + p.vz * tb);
          dummy.rotation.set(0.3, p.spin * tb, Math.sin(tb * 3 + i) * 0.4);
          dummy.scale.setScalar(p.s * Math.min(1, tb * 6) * Math.max(0, 1 - tb / 2.2));
        }
        dummy.updateMatrix();
        im.setMatrixAt(i, dummy.matrix);
      });
      im.instanceMatrix.needsUpdate = true;
    }
  });
  return (
    <>
      {[L, Rg].map((ref, i) => (
        <group key={i} ref={ref}>
          <mesh geometry={rim} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -R * 0.08]}>
            <meshPhysicalMaterial color="#ffffff" roughness={0.2} clearcoat={1} />
          </mesh>
          {mats && <mesh geometry={disc} material={mats[i]} position={[0, 0, 0.5]} />}
        </group>
      ))}
      <instancedMesh ref={inst} args={[heart, undefined, N_HEARTS]}>
        <meshPhysicalMaterial color={color} roughness={0.3} clearcoat={0.8} emissive={new Color(color)} emissiveIntensity={0.25} />
      </instancedMesh>
    </>
  );
}
