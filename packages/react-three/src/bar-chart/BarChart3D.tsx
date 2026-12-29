import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import { Color, ExtrudeGeometry, PMREMGenerator, Shape, Vector3, type Group, type Mesh, type MeshPhysicalMaterial } from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { stepSpring, springs, type SpringState, type Tone } from "@aadi-ui/core";
import { BarChart, useReducedMotion, useWebGL, cx } from "@aadi-ui/react";
import { useCssVar, useLatest, useVisible } from "../utils";
import "./bar-chart.css";

export interface BarDatum3D {
  label: string;
  value: number | null | undefined;
}

export interface BarChart3DProps {
  /** Bars: label and value. */
  data: BarDatum3D[];
  /** Required: names the chart for screen readers and captions the data table. */
  title: string;
  /** Bar colour. Default "blue". */
  tone?: Tone;
  /** Formats values for labels and screen readers. */
  formatValue?: (v: number) => string;
  /** Unit read after each value ("visits"). */
  unit?: string;
  /** Canvas height in px. */
  height?: number;
  /** Extra class on the root element. */
  className?: string;
  /** Inline styles for the root element. */
  style?: CSSProperties;
}

const MAX_H = 2.2;

/**
 * Bars as rounded glossy pillars on a soft studio floor. Grows on springs, dims the
 * others when one is hovered, leans slightly with the pointer. Without WebGL it
 * renders the 2D BarChart with the same data, so nothing is lost.
 */
export function BarChart3D({ data, title, tone = "blue", formatValue = (v) => v.toLocaleString(), unit, height = 360, className, style }: BarChart3DProps) {
  const webgl = useWebGL();
  const wrap = useRef<HTMLDivElement>(null);
  const visible = useVisible(wrap);
  const color = useCssVar(wrap, `--lk-${tone}-fill`);
  const [hover, setHover] = useState<number | null>(null);
  const overlay = useRef<HTMLDivElement>(null);

  const clean = useMemo(
    () => data.map((d) => ({ label: d.label, value: typeof d.value === "number" && Number.isFinite(d.value) ? d.value : null })),
    [data],
  );
  const maxAbs = Math.max(1e-9, ...clean.map((d) => Math.abs(d.value ?? 0)));
  const labelEvery = clean.length > 14 ? Math.ceil(clean.length / 10) : 1;
  const hovered = hover !== null ? clean[hover] : undefined;

  // One stable wrapper for both modes, so theme/visibility observers keep working when
  // WebGL is switched on or off at runtime.
  if (!webgl) {
    return (
      <div ref={wrap as React.RefObject<HTMLDivElement>} className={className} style={style}>
        <BarChart data={data} title={title} tone={tone} formatValue={formatValue} unit={unit} height={height} />
      </div>
    );
  }

  return (
    <figure ref={wrap} className={cx("lk-bars3d", className)} style={{ ...style, height }} data-tone={tone}>
      <figcaption className="lk-sr-only">{title}</figcaption>
      <div className="lk-sr-only"><table>
        <caption>{title}</caption>
        <tbody>
          {clean.map((d, i) => (
            <tr key={i}>
              <th scope="row">{d.label}</th>
              <td>{d.value === null ? "No data" : `${formatValue(d.value)}${unit ? ` ${unit}` : ""}`}</td>
            </tr>
          ))}
        </tbody>
      </table></div>
      <Canvas
        aria-hidden="true"
        frameloop={visible ? "demand" : "never"}
        dpr={[1, 2]}
        // Long lens from further back: less perspective stretch on the outer bars.
        camera={{ position: [0, 4.4, 15], fov: 17 }}
        gl={{ antialias: true, powerPreference: "low-power" }}
      >
        <Studio />
        <Scene data={clean} maxAbs={maxAbs} color={color} overlay={overlay} hover={hover} onHover={setHover} />
      </Canvas>
      <div ref={overlay} className="lk-bars3d__overlay" aria-hidden="true">
        {clean.map((d, i) =>
          i % labelEvery === 0 ? (
            <span key={i} className="lk-bars3d__label" data-label={i} data-active={hover === i || undefined}>
              {d.label}
            </span>
          ) : null,
        )}
        <div className="lk-bars3d__tip" data-tip hidden={!hovered}>
          {hovered && (
            <>
              <span>{hovered.label}</span>
              <strong>
                {hovered.value === null ? "No data" : formatValue(hovered.value)}
                {unit && hovered.value !== null && <small> {unit}</small>}
              </strong>
            </>
          )}
        </div>
      </div>
    </figure>
  );
}

/** Soft studio lighting generated in code (no HDR download). */
function Studio() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    const pmrem = new PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const env = pmrem.fromScene(room, 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.45; // full-strength studio light washes the colour out
    return () => {
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);
  return (
    <>
      <ambientLight intensity={0.15} />
      <directionalLight position={[4, 8, 6]} intensity={1.4} />
      <directionalLight position={[-6, 3, 2]} intensity={0.35} />
    </>
  );
}

/**
 * Rounded-rectangle footprint extruded upward. The rounding is on the vertical edges,
 * so scaling the bar's height never stretches the corners.
 */
function pillarGeometry(w: number, r: number) {
  const s = new Shape();
  const h = w / 2;
  s.moveTo(-h + r, -h);
  s.lineTo(h - r, -h);
  s.quadraticCurveTo(h, -h, h, -h + r);
  s.lineTo(h, h - r);
  s.quadraticCurveTo(h, h, h - r, h);
  s.lineTo(-h + r, h);
  s.quadraticCurveTo(-h, h, -h, h - r);
  s.lineTo(-h, -h + r);
  s.quadraticCurveTo(-h, -h, -h + r, -h);
  const g = new ExtrudeGeometry(s, { depth: 1, bevelEnabled: false, curveSegments: 8 });
  g.rotateX(-Math.PI / 2); // extrude along +Y, base at y = 0
  return g;
}

function Scene({
  data,
  maxAbs,
  color,
  overlay,
  hover,
  onHover,
}: {
  data: Array<{ label: string; value: number | null }>;
  maxAbs: number;
  color: string;
  overlay: React.RefObject<HTMLDivElement | null>;
  hover: number | null;
  onHover: (i: number | null) => void;
}) {
  const reduced = useReducedMotion();
  const invalidate = useThree((s) => s.invalidate);
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const vpW = useThree((s) => s.viewport.getCurrentViewport(s.camera, [0, 0, 0]).width);
  const group = useRef<Group>(null);
  const pointer = useRef({ x: 0, y: 0 });
  const v = useMemo(() => new Vector3(), []);

  const n = Math.max(data.length, 1);
  const pitch = Math.min(1.05, (vpW * 0.78) / n);
  const barW = pitch * 0.62;
  const total = pitch * (n - 1);
  const xs = data.map((_, i) => -total / 2 + i * pitch);
  const geometry = useMemo(() => pillarGeometry(barW, Math.min(0.14, barW * 0.3)), [barW]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  const base = useMemo(() => new Color(color), [color]);
  const states = useRef<SpringState[]>([]);
  if (states.current.length !== n) states.current = data.map((_, i) => states.current[i] ?? { value: 0, velocity: 0 });
  const lift = useRef<SpringState[]>([]);
  if (lift.current.length !== n) lift.current = data.map((_, i) => lift.current[i] ?? { value: 0, velocity: 0 });
  const tilt = useRef({ x: { value: 0, velocity: 0 }, y: { value: 0, velocity: 0 } });
  const targets = useLatest(data.map((d) => ((d.value ?? 0) / maxAbs) * MAX_H));
  const meshes = useRef<Array<Mesh | null>>([]);

  useEffect(() => {
    camera.lookAt(0, MAX_H * 0.38, 0);
    invalidate();
  }, [camera, invalidate]);

  const place = (el: HTMLElement, x: number, y: number, z: number) => {
    v.set(x, y, z);
    group.current!.localToWorld(v);
    v.project(camera);
    el.style.transform = `translate(${((v.x + 1) / 2) * size.width}px, ${((1 - v.y) / 2) * size.height}px) translate(-50%, -50%)`;
  };

  useFrame((state, dt) => {
    let moving = false;
    targets.current.forEach((target, i) => {
      const s = states.current[i]!;
      const l = lift.current[i]!;
      if (reduced) {
        s.value = target;
        s.velocity = 0;
      } else {
        if (stepSpring(s, target, springs.glide, dt)) moving = true;
        if (stepSpring(l, hover === i ? 1 : 0, springs.press, dt)) moving = true;
      }
      const m = meshes.current[i];
      if (m) {
        const h = Math.max(Math.abs(s.value), 0.001);
        m.scale.y = s.value >= 0 ? h : -h; // negative values grow downward
        m.position.y = reduced ? 0 : l.value * 0.06;
        const mat = m.material as MeshPhysicalMaterial;
        const target = data[i]!.value === null ? 0.18 : hover !== null && hover !== i ? 0.35 : 1;
        const next = reduced ? target : mat.opacity + (target - mat.opacity) * Math.min(1, dt * 14);
        mat.opacity = next;
        mat.emissiveIntensity = reduced ? (hover === i ? 0.18 : 0) : l.value * 0.18;
        if (Math.abs(next - target) > 0.01) moving = true;
      }
    });
    if (group.current) {
      if (!reduced) {
        if (stepSpring(tilt.current.x, pointer.current.y * 0.05, springs.follow, dt)) moving = true;
        if (stepSpring(tilt.current.y, pointer.current.x * 0.14, springs.follow, dt)) moving = true;
      }
      group.current.rotation.x = tilt.current.x.value;
      group.current.rotation.y = tilt.current.y.value;
      group.current.updateMatrixWorld();
    }
    const ov = overlay.current;
    if (ov && group.current) {
      ov.dataset.ready = ""; // labels stay hidden until positioned (no flash in the corner)
      ov.querySelectorAll<HTMLElement>("[data-label]").forEach((el) => {
        const i = Number(el.dataset.label);
        place(el, xs[i]!, Math.min(0, states.current[i]!.value) - 0.3, barW / 2 + 0.05);
      });
      const tip = ov.querySelector<HTMLElement>("[data-tip]");
      if (tip && hover !== null) place(tip, xs[hover]!, Math.max(states.current[hover]!.value, 0) + 0.55, 0);
    }
    if (moving) state.invalidate();
  });

  return (
    <>
      <group
        ref={group}
        onPointerMove={(e) => {
          pointer.current = { x: e.pointer.x, y: e.pointer.y };
          invalidate();
        }}
        onPointerLeave={() => {
          pointer.current = { x: 0, y: 0 };
          onHover(null);
          invalidate();
        }}
      >
        {data.map((d, i) => (
          <mesh
            key={i}
            ref={(m) => {
              meshes.current[i] = m;
            }}
            position={[xs[i]!, 0, 0]}
            geometry={geometry}
            onPointerOver={(e) => {
              e.stopPropagation();
              onHover(i);
              invalidate();
            }}
            onPointerOut={() => {
              if (hover === i) onHover(null);
              invalidate();
            }}
          >
            <meshPhysicalMaterial
              color={base}
              emissive={base}
              emissiveIntensity={0}
              roughness={0.32}
              metalness={0}
              clearcoat={1}
              clearcoatRoughness={0.12}
              sheen={0.4}
              transparent
              opacity={d.value === null ? 0.18 : 1}
            />
          </mesh>
        ))}
      </group>
      <ContactShadows position={[0, -0.001, 0]} scale={total + pitch * 3} far={3} blur={2.6} opacity={0.32} resolution={512} />
    </>
  );
}
