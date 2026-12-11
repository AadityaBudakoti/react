import { useEffect, useMemo, useRef, useState, type MutableRefObject, type ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Color, type Group, type Mesh, type MeshPhysicalMaterial } from "three";
import { springs, stepSpring, cappedDpr, type SpringState } from "@aadi-ui/core";
import { cx, useIsoLayoutEffect, useReducedMotion, useWebGL } from "@aadi-ui/react";
import { GradientPlane } from "../GradientPlane";
import { useLatest, useVisible } from "../utils";
import { PixelPerspective, StudioEnvironment, glassCapsuleGeometry, isLowPower, useReducedTransparency } from "./shared";
import "./showpieces.css";

export interface GlassTab {
  id: string;
  label: string;
  icon: ReactNode;
  /** Icon when selected (e.g. the filled variant). */
  activeIcon?: ReactNode;
  /** Number badge, or true for a dot. */
  badge?: number | boolean;
}

export interface GlassTabBar3DProps {
  /** Tabs: id, label, icon, optional badge. */
  items: GlassTab[];
  /** Id of the selected tab. */
  value: string;
  /** Called with the new value. */
  onValueChange: (id: string) => void;
  /** Called when the selected tab is pressed again (scroll to top). */
  onReselect?: (id: string) => void;
  /** R3F content rendered behind the glass (z < 0). Default: a drifting gradient with floating shapes. */
  backdrop?: ReactNode;
  /** Height of the showcase area (px). The bar sits at the bottom. */
  height?: number;
  /** Show labels under icons. */
  labels?: boolean;
  /** Accessible name of the navigation landmark. */
  label?: string;
  /** Extra class on the root element. */
  className?: string;
  /** Called with "3d" | "fallback" when the rendering mode settles. */
  onModeChange?: (mode: "3d" | "fallback") => void;
}

interface Layout {
  w: number;
  h: number;
  bar: { x: number; y: number; w: number; h: number };
  tabs: Array<{ x: number; w: number }>;
}

/** Shared, per-frame drag state (read by the 3D lens without re-rendering). */
interface DragState {
  /** Lens centre, container coords (x from container centre). Null when not dragging. */
  x: number | null;
}

/**
 * An Apple-style glass tab bar. At rest the selection is a soft, lighter capsule set
 * into a frosted bar. Press and drag it (or drag anywhere on the bar) and it lifts
 * into a clear lens that follows your finger and magnifies a little; let go and it
 * settles on the nearest tab. Taps, keyboard (← → Home End between tabs) and screen
 * readers use the normal DOM buttons over the glass. Without WebGL, or with Reduce
 * Transparency, it's a CSS bar with the same draggable pill.
 */
export function GlassTabBar3D({ items, value, onValueChange, onReselect, backdrop, height = 240, labels = true, label = "Main", className, onModeChange }: GlassTabBar3DProps) {
  const webgl = useWebGL();
  const reducedT = useReducedTransparency();
  const reduced = useReducedMotion();
  const wrap = useRef<HTMLDivElement>(null);
  const nav = useRef<HTMLElement>(null);
  const visible = useVisible(wrap);
  const [layout, setLayout] = useState<Layout | null>(null);
  const [ready, setReady] = useState(false);
  const [lost, setLost] = useState(false);
  const use3d = webgl && !reducedT && !lost;
  const activeIndex = Math.max(0, items.findIndex((i) => i.id === value));
  const dragRef = useRef<DragState>({ x: null });
  const [dragX, setDragX] = useState<number | null>(null);
  const press = useRef<{ id: number; sx: number; started: boolean } | null>(null);
  const suppressClick = useRef(false);

  useEffect(() => onModeChange?.(use3d && ready ? "3d" : "fallback"), [use3d, ready, onModeChange]);
  useEffect(() => {
    if (!use3d) setReady(false);
  }, [use3d]);

  // Measure the DOM bar and tabs so the glass lines up with them (also on RTL, resize, font load).
  useIsoLayoutEffect(() => {
    const el = wrap.current;
    const n = nav.current;
    if (!el || !n) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      const b = n.getBoundingClientRect();
      const tabs = Array.from(n.querySelectorAll<HTMLElement>("[data-tab]")).map((t) => {
        const tr = t.getBoundingClientRect();
        return { x: tr.left + tr.width / 2 - r.left - r.width / 2, w: tr.width };
      });
      setLayout({ w: r.width, h: r.height, bar: { x: b.left + b.width / 2 - r.left - r.width / 2, y: r.height / 2 - (b.top + b.height / 2 - r.top), w: b.width, h: b.height }, tabs });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    ro.observe(n);
    const mo = new MutationObserver(measure);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["dir"] });
    return () => {
      ro.disconnect();
      mo.disconnect();
    };
  }, [items.length, labels]);

  /** Pointer clientX → lens centre in container coords, clamped to the first/last tab. */
  const toLensX = (clientX: number) => {
    const el = wrap.current;
    if (!el || !layout?.tabs.length) return 0;
    const r = el.getBoundingClientRect();
    const x = clientX - r.left - r.width / 2;
    const xs = layout.tabs.map((t) => t.x);
    return Math.min(Math.max(x, Math.min(...xs)), Math.max(...xs));
  };
  const nearest = (x: number) => {
    if (!layout) return activeIndex;
    let best = 0;
    layout.tabs.forEach((t, i) => {
      if (Math.abs(t.x - x) < Math.abs(layout.tabs[best]!.x - x)) best = i;
    });
    return best;
  };
  const setDrag = (x: number | null) => {
    dragRef.current.x = x;
    setDragX(x);
  };
  const hoverIndex = dragX == null ? -1 : nearest(dragX);
  const select = (i: number) => {
    const it = items[i];
    if (!it) return;
    if (it.id === value) onReselect?.(it.id);
    else onValueChange(it.id);
  };

  const pill = layout?.tabs[activeIndex];
  const pillW = pill ? pill.w - 8 : 0;
  const pillX = layout && pill ? (dragX ?? pill.x) - layout.bar.x + layout.bar.w / 2 - pillW / 2 : 0;

  return (
    <div ref={wrap} className={cx("lk-gtb", className)} style={{ height }} data-mode={use3d && ready ? "3d" : "fallback"} data-dragging={dragX != null || undefined}>
      {/* CSS backdrop under everything: shown until the first 3D frame and as the fallback. */}
      <div className="lk-gtb__bg" aria-hidden="true">
        <span /><span /><span />
      </div>
      {use3d && layout && (
        <Canvas
          className="lk-gtb__canvas"
          aria-hidden="true"
          dpr={[1, cappedDpr(isLowPower() ? 1.5 : 2)]}
          gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
          frameloop={visible ? (reduced ? "demand" : "always") : "never"}
          onCreated={({ gl }) => {
            gl.domElement.addEventListener("webglcontextlost", (e) => {
              e.preventDefault();
              setLost(true);
            });
          }}
        >
          <PixelPerspective fov={28} />
          <StudioEnvironment intensity={0.5} />
          <ambientLight intensity={0.6} />
          <directionalLight position={[200, 300, 400]} intensity={1.2} />
          {backdrop ?? <DefaultBackdrop w={layout.w} h={layout.h} reduced={reduced} />}
          <Glass layout={layout} index={activeIndex} drag={dragRef} dragging={dragX != null} reduced={reduced} onFirstFrame={() => setReady(true)} />
        </Canvas>
      )}
      <nav
        ref={nav}
        className="lk-gtb__bar"
        aria-label={label}
        data-labels={labels || undefined}
        onPointerDown={(e) => {
          if (e.button !== 0 || !layout) return;
          press.current = { id: e.pointerId, sx: e.clientX, started: false };
        }}
        onPointerMove={(e) => {
          const p = press.current;
          if (!p || p.id !== e.pointerId) return;
          if (!p.started) {
            if (Math.abs(e.clientX - p.sx) < 6) return;
            // It's a drag, not a tap: pick the lens up.
            p.started = true;
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              /* pointer already gone */
            }
          }
          setDrag(toLensX(e.clientX));
        }}
        onPointerUp={(e) => {
          const p = press.current;
          press.current = null;
          if (!p || p.id !== e.pointerId || !p.started) return;
          const i = nearest(toLensX(e.clientX));
          suppressClick.current = true;
          window.setTimeout(() => (suppressClick.current = false), 0);
          setDrag(null);
          select(i);
          // Keep keyboard focus where the selection landed.
          nav.current?.querySelectorAll<HTMLButtonElement>(".lk-gtb__tab")[i]?.focus({ preventScroll: true });
        }}
        onPointerCancel={() => {
          press.current = null;
          setDrag(null);
        }}
        onClickCapture={(e) => {
          // The click that ends a drag already selected a tab.
          if (suppressClick.current) {
            e.preventDefault();
            e.stopPropagation();
            suppressClick.current = false;
          }
        }}
        onKeyDown={(e) => {
          if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
          const btns = Array.from(nav.current?.querySelectorAll<HTMLButtonElement>(".lk-gtb__tab") ?? []);
          const i = btns.indexOf(document.activeElement as HTMLButtonElement);
          if (i < 0) return;
          e.preventDefault();
          const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
          const step = (e.key === "ArrowRight") !== rtl ? 1 : -1;
          const next = e.key === "Home" ? 0 : e.key === "End" ? btns.length - 1 : Math.min(btns.length - 1, Math.max(0, i + step));
          btns[next]?.focus();
        }}
      >
        {/* CSS pill (fallback mode only); follows the finger while dragging. */}
        {pill && (
          <span
            className="lk-gtb__pill"
            aria-hidden="true"
            style={{ width: pillW, transform: `translateX(${pillX}px)${dragX != null ? " scale(1.08)" : ""}` }}
            data-reduced={reduced || undefined}
            data-dragging={dragX != null || undefined}
          />
        )}
        {items.map((it, i) => {
          const active = it.id === value;
          const badge = typeof it.badge === "number" && it.badge > 0 ? `, ${it.badge} new` : it.badge === true ? ", new activity" : "";
          return (
            <span key={it.id} className="lk-gtb__cell" data-tab="" data-hover={i === hoverIndex || undefined}>
              <button
                type="button"
                className="lk-gtb__tab"
                aria-current={active ? "page" : undefined}
                aria-label={labels ? undefined : `${it.label}${badge}`}
                onClick={() => select(i)}
              >
                <span className="lk-gtb__icon" aria-hidden="true">
                  {active && it.activeIcon ? it.activeIcon : it.icon}
                </span>
                {labels && (
                  <span className="lk-gtb__label">
                    {it.label}
                    {badge && <span className="lk-sr-only">{badge}</span>}
                  </span>
                )}
              </button>
              {/* The badge sits outside the button so its digits never compete with the label for the accessible name. */}
              {it.badge ? (
                <span className="lk-gtb__badge" aria-hidden="true" data-dot={it.badge === true || undefined}>
                  {typeof it.badge === "number" ? (it.badge > 99 ? "99+" : it.badge) : null}
                </span>
              ) : null}
            </span>
          );
        })}
      </nav>
    </div>
  );
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const REST_TINT = new Color("#b4b9c8");
const LIFT_TINT = new Color("#ffffff");

/**
 * Frosted bar + selection capsule. At rest the capsule is frosted and a little
 * lighter than the bar; lifted (dragging) it grows slightly, clears up and bends
 * the light at its rim — no wobble or stretch.
 */
function Glass({ layout, index, drag, dragging, reduced, onFirstFrame }: { layout: Layout; index: number; drag: MutableRefObject<DragState>; dragging: boolean; reduced: boolean; onFirstFrame: () => void }) {
  const lens = useRef<Mesh>(null);
  const lensMat = useRef<MeshPhysicalMaterial>(null);
  const invalidate = useThree((s) => s.invalidate);
  const first = useRef(true);
  const target = layout.tabs[index] ?? layout.tabs[0] ?? { x: 0, w: 60 };
  const pos = useRef<SpringState>({ value: target.x, velocity: 0 });
  const wid = useRef<SpringState>({ value: target.w, velocity: 0 });
  const lift = useRef<SpringState>({ value: 0, velocity: 0 });
  const t = useLatest({ x: target.x, w: target.w, reduced, dragging });
  const { bar } = layout;
  const lensH = bar.h - 10;
  const slabGeo = useMemo(() => glassCapsuleGeometry(bar.w, bar.h, 10, 4), [bar.w, bar.h]);
  const lensGeo = useMemo(() => glassCapsuleGeometry(100, lensH, 8, 3.5), [lensH]);
  useEffect(() => () => slabGeo.dispose(), [slabGeo]);
  useEffect(() => () => lensGeo.dispose(), [lensGeo]);

  useEffect(() => {
    if (t.current.reduced && !t.current.dragging) {
      pos.current = { value: target.x, velocity: 0 };
      wid.current = { value: target.w, velocity: 0 };
    }
    invalidate();
  }, [target.x, target.w, dragging, invalidate, t]);

  useFrame((_, dt) => {
    if (first.current) {
      first.current = false;
      onFirstFrame();
    }
    const dx = drag.current.x;
    const goal = dx ?? t.current.x;
    // Follows the finger tightly while dragging; settles with a soft, non-bouncy spring.
    const follow = dx != null ? { stiffness: 900, damping: 60, mass: 1 } : { stiffness: 380, damping: 36, mass: 1 };
    let m1: boolean;
    if (t.current.reduced && dx == null) {
      pos.current = { value: goal, velocity: 0 };
      m1 = false;
    } else m1 = stepSpring(pos.current, goal, follow, dt);
    const m2 = stepSpring(wid.current, t.current.w, springs.glide, dt);
    const m3 = stepSpring(lift.current, dx != null ? 1 : 0, { stiffness: 420, damping: 34, mass: 1 }, dt);
    const k = Math.max(0, Math.min(1, lift.current.value));
    const L = lens.current;
    if (L) {
      const lw = Math.max(20, wid.current.value - 8) / 100;
      const grow = 1 + k * 0.16;
      L.position.set(pos.current.value, 0, 6 + k * 10);
      L.scale.set(lw * grow, grow, 1);
    }
    const M = lensMat.current;
    if (M) {
      // Frosted and lighter at rest → clear, gently magnifying when lifted.
      M.roughness = mix(0.3, 0.04, k);
      M.thickness = mix(5, 20, k);
      M.ior = mix(1.12, 1.32, k);
      M.envMapIntensity = mix(0.25, 0.6, k);
      // A slightly smoked tint at rest keeps white labels readable; clear when lifted.
      M.color.copy(REST_TINT).lerp(LIFT_TINT, k);
    }
    if (m1 || m2 || m3) invalidate();
  });

  return (
    <group position={[bar.x, bar.y, 0]}>
      {/* the bar: smoked, frosted, thin, with a soft bevelled rim */}
      <mesh geometry={slabGeo} position={[0, 0, -5]}>
        <meshPhysicalMaterial
          transmission={1}
          thickness={10}
          roughness={0.5}
          ior={1.2}
          color={new Color("#767b8c")}
          attenuationColor={new Color("#5a6076")}
          attenuationDistance={200}
          specularIntensity={0.35}
          clearcoat={0.25}
          clearcoatRoughness={0.4}
          envMapIntensity={0.25}
        />
      </mesh>
      {/* the selection capsule (width via scale, 100 px base) */}
      <group position={[-bar.x, 0, 0]}>
        <mesh ref={lens} geometry={lensGeo} position={[target.x, 0, 6]}>
          <meshPhysicalMaterial ref={lensMat} transmission={1} thickness={5} roughness={0.3} ior={1.12} color="#b4b9c8" specularIntensity={0.5} envMapIntensity={0.25} />
        </mesh>
      </group>
    </group>
  );
}

/** Drifting gradient and a few floating shapes, so the glass has something to bend. */
function DefaultBackdrop({ w, h, reduced }: { w: number; h: number; reduced: boolean }) {
  const shapes = useRef<Group>(null);
  const time = useRef(0);
  const items = useMemo(
    () => [
      { kind: "sphere", x: -0.32, y: -0.28, s: 0.16, c: "#ff375f", sp: 0.7 },
      { kind: "torus", x: 0.05, y: -0.33, s: 0.12, c: "#ffd60a", sp: 1 },
      { kind: "box", x: 0.3, y: -0.25, s: 0.12, c: "#0a84ff", sp: 0.85 },
      { kind: "sphere", x: 0.38, y: 0.18, s: 0.1, c: "#30d158", sp: 0.6 },
      { kind: "torus", x: -0.38, y: 0.2, s: 0.09, c: "#bf5af2", sp: 0.9 },
    ],
    [],
  );
  useFrame((_, dt) => {
    if (reduced) return;
    time.current += dt;
    const g = shapes.current;
    if (!g) return;
    g.children.forEach((c, i) => {
      const it = items[i]!;
      const tt = time.current * it.sp;
      c.position.x = it.x * w + Math.sin(tt + i) * w * 0.08;
      c.position.y = it.y * h + Math.cos(tt * 0.8 + i * 2) * h * 0.05;
      c.rotation.x = tt * 0.6;
      c.rotation.y = tt * 0.9;
    });
  });
  const base = Math.min(w, h * 2);
  return (
    <>
      <GradientPlane palette="aurora" size={[w * 2.2, h * 2.2]} position={[0, 0, -260]} />
      <group ref={shapes}>
        {items.map((it, i) => {
          const s = it.s * base;
          return (
            <mesh key={i} position={[it.x * w, it.y * h, -60]}>
              {it.kind === "sphere" ? <sphereGeometry args={[s / 2, 32, 24]} /> : it.kind === "torus" ? <torusGeometry args={[s / 2.4, s / 7, 20, 48]} /> : <boxGeometry args={[s * 0.8, s * 0.8, s * 0.8]} />}
              <meshStandardMaterial color={it.c} roughness={0.35} metalness={0.1} />
            </mesh>
          );
        })}
      </group>
    </>
  );
}
