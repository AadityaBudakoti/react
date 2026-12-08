import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Canvas, invalidate as invalidateAll, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, RoundedBox } from "@react-three/drei";
import { BoxGeometry, Color, DoubleSide, ExtrudeGeometry, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace, TextureLoader, type Group, type Mesh, type Texture } from "three";
import { cappedDpr, stepSpring, type SpringState } from "@lib/core";
import { cx, useReducedMotion, useWebGL } from "@lib/react";
import { useLatest, useVisible } from "../utils";
import { PixelPerspective, StudioEnvironment, isLowPower, roundedRectShape, useReducedTransparency } from "./shared";
import "./showpieces.css";
import "./commerce3d.css";

function useTextures(urls: string[]): Texture[] | null {
  const [tex, setTex] = useState<Texture[] | null>(null);
  const key = urls.join("|");
  useEffect(() => {
    let live = true;
    const loader = new TextureLoader();
    Promise.all(
      urls.map(
        (u) =>
          new Promise<Texture>((res, rej) =>
            loader.load(
              u,
              (t) => {
                t.colorSpace = SRGBColorSpace;
                t.anisotropy = 8;
                res(t);
              },
              undefined,
              rej,
            ),
          ),
      ),
    )
      .then((t) => live && setTex(t))
      .catch(() => live && setTex(null));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  useEffect(() => () => tex?.forEach((t) => t.dispose()), [tex]);
  return tex;
}

const onLost = (set: (v: boolean) => void) => ({ gl }: { gl: { domElement: HTMLCanvasElement } }) => {
  gl.domElement.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    set(true);
  });
};

/* ================================================================== product spin */

export interface ProductSpin3DFaces {
  front: string;
  back: string;
  left: string;
  right: string;
  top?: string;
  bottom?: string;
}

export interface ProductSpin3DProps {
  /** Photos (or renders) of each side of a boxed product. */
  faces: ProductSpin3DFaces;
  /** Box proportions [width, height, depth]; the longest side fills ~60% of the view. */
  proportions?: [number, number, number];
  /** Product name, for labels. */
  label: string;
  height?: number;
  /** Background colour of the stage. */
  background?: string;
  className?: string;
}

const SIDES = ["front", "right side", "back", "left side"];

/**
 * A boxed product you can turn: drag (with momentum), arrow keys, or the buttons.
 * It settles facing a side and says which ("Showing the back"). Without WebGL or
 * with reduced motion it's the same four photos with Previous / Next.
 */
export function ProductSpin3D({ faces, proportions = [1, 1.35, 0.45], label, height = 360, background, className }: ProductSpin3DProps) {
  const webgl = useWebGL();
  const reduced = useReducedMotion();
  const wrap = useRef<HTMLDivElement>(null);
  const visible = useVisible(wrap);
  const [lost, setLost] = useState(false);
  const [ready, setReady] = useState(false);
  const use3d = webgl && !lost;
  const [side, setSide] = useState(0);
  const target = useRef<{ ry: number; rx: number; vel: number; drag: boolean }>({ ry: 0, rx: -0.12, vel: 0, drag: false });
  const drag = useRef<{ id: number; x: number; y: number; t: number } | null>(null);
  const id = useId();
  const turn = (dir: 1 | -1) => {
    const t = target.current;
    t.ry = Math.round(t.ry / (Math.PI / 2)) * (Math.PI / 2) - dir * (Math.PI / 2);
    t.vel = 0;
    setSide((s) => (s + dir + 4) % 4);
    invalidateAll();
  };
  const imgs = [faces.front, faces.right, faces.back, faces.left];
  return (
    <div className={cx("lk-spin", className)} style={{ height, background }} data-mode={use3d && ready ? "3d" : "fallback"}>
      <div
        ref={wrap}
        className="lk-spin__stage"
        role="group"
        aria-roledescription="3D product view"
        aria-label={`${label}. Drag or use the arrow keys to turn it.`}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
            e.preventDefault();
            const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
            turn((e.key === "ArrowRight") !== rtl ? 1 : -1);
          }
        }}
        onPointerDown={(e) => {
          if (!use3d || e.button !== 0) return;
          drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() };
          target.current.drag = true;
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d || d.id !== e.pointerId) return;
          const now = performance.now();
          const dx = e.clientX - d.x;
          const dy = e.clientY - d.y;
          const t = target.current;
          t.ry += dx * 0.012;
          t.rx = Math.max(-0.5, Math.min(0.35, t.rx + dy * 0.006));
          t.vel = (dx * 0.012) / Math.max(1, now - d.t) * 16;
          drag.current = { ...d, x: e.clientX, y: e.clientY, t: now };
          invalidateAll();
        }}
        onPointerUp={(e) => {
          const d = drag.current;
          drag.current = null;
          if (!d || d.id !== e.pointerId) return;
          const t = target.current;
          t.drag = false;
          // Momentum, then settle on the nearest side.
          const fling = reduced ? 0 : Math.max(-Math.PI / 2, Math.min(Math.PI / 2, t.vel * 10));
          t.ry = Math.round((t.ry + fling) / (Math.PI / 2)) * (Math.PI / 2);
          t.vel = 0;
          const idx = (((Math.round(-t.ry / (Math.PI / 2)) % 4) + 4) % 4) as number;
          setSide(idx);
          invalidateAll();
        }}
      >
        {use3d ? (
          <Canvas className="lk-spin__canvas" aria-hidden="true" dpr={[1, cappedDpr(isLowPower() ? 1.5 : 2)]} gl={{ antialias: true, alpha: true }} frameloop={visible ? "demand" : "never"} onCreated={onLost(setLost)} shadows={false}>
            <PixelPerspective fov={30} />
            <StudioEnvironment intensity={0.5} />
            <ambientLight intensity={0.35} />
            <directionalLight position={[300, 500, 600]} intensity={1.1} />
            <SpinBox faces={faces} proportions={proportions} target={target} reduced={reduced} onReady={() => setReady(true)} />
          </Canvas>
        ) : (
          <div className="lk-spin__flat">
            <img src={imgs[side]} alt={`${label}, ${SIDES[side]}`} />
          </div>
        )}
      </div>
      <div className="lk-spin__controls">
        <button type="button" className="lk-spin__btn" onClick={() => turn(-1)} aria-label={`Turn ${label} left`} aria-controls={id}>
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
        </button>
        <span className="lk-spin__side" id={id} aria-live="polite">
          Showing the {SIDES[side]}
        </span>
        <button type="button" className="lk-spin__btn" onClick={() => turn(1)} aria-label={`Turn ${label} right`} aria-controls={id}>
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
        </button>
      </div>
    </div>
  );
}

function SpinBox({ faces, proportions, target, reduced, onReady }: { faces: ProductSpin3DFaces; proportions: [number, number, number]; target: React.MutableRefObject<{ ry: number; rx: number; vel: number; drag: boolean }>; reduced: boolean; onReady: () => void }) {
  const size = useThree((s) => s.size);
  const invalidate = useThree((s) => s.invalidate);
  const group = useRef<Group>(null);
  // three box material order: +x, -x, +y, -y, +z, -z
  const tex = useTextures([faces.right, faces.left, faces.top ?? faces.front, faces.bottom ?? faces.front, faces.front, faces.back]);
  const s = Math.min(size.width, size.height) * 0.6 / Math.max(...proportions);
  const [w, h, d] = proportions.map((p) => p * s) as [number, number, number];
  const geo = useMemo(() => new BoxGeometry(w, h, d), [w, h, d]);
  const mats = useMemo(() => (tex ? tex.map((t) => new MeshStandardMaterial({ map: t, roughness: 0.72, metalness: 0, envMapIntensity: 0.35 })) : null), [tex]);
  useEffect(() => () => geo.dispose(), [geo]);
  useEffect(() => () => mats?.forEach((m) => m.dispose()), [mats]);
  const ry = useRef<SpringState>({ value: 0, velocity: 0 });
  const rx = useRef<SpringState>({ value: -0.12, velocity: 0 });
  const first = useRef(true);
  const t = useLatest({ reduced });
  useEffect(() => {
    if (mats) invalidate();
  }, [mats, invalidate]);
  useFrame((_, dt) => {
    if (!mats) return;
    if (first.current) {
      first.current = false;
      onReady();
    }
    const tg = target.current;
    let m1 = false;
    let m2 = false;
    if (t.current.reduced || tg.drag) {
      ry.current = { value: tg.ry, velocity: 0 };
      rx.current = { value: tg.rx, velocity: 0 };
    } else {
      m1 = stepSpring(ry.current, tg.ry, { stiffness: 120, damping: 18, mass: 1 }, dt);
      m2 = stepSpring(rx.current, tg.rx, { stiffness: 120, damping: 18, mass: 1 }, dt);
    }
    if (group.current) {
      group.current.rotation.y = ry.current.value;
      group.current.rotation.x = rx.current.value;
    }
    if (m1 || m2) invalidate();
  });
  return (
    <>
      <group ref={group}>{mats && <mesh geometry={geo} material={mats} />}</group>
      <ContactShadows position={[0, -h / 2 - 18, 0]} scale={w * 2.4} blur={2.6} opacity={0.35} far={h} resolution={256} frames={1} />
    </>
  );
}

/* ================================================================== glass card */

export interface GlassCard3DProps {
  children: ReactNode;
  /** Padding around the card where the glass edge and backdrop show (px). */
  inset?: number;
  className?: string;
}

/**
 * Real refractive glass behind any DOM card (a quote, an offer): a frosted slab
 * over soft colour orbs, tilting slightly toward the pointer and rising in when it
 * appears. The card stays DOM (text, buttons, focus). Falls back to the card's own
 * CSS glass without WebGL or with Reduce Transparency.
 */
export function GlassCard3D({ children, inset = 28, className }: GlassCard3DProps) {
  const webgl = useWebGL();
  const reducedT = useReducedTransparency();
  const reduced = useReducedMotion();
  const wrap = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const visible = useVisible(wrap);
  const [lost, setLost] = useState(false);
  const [ready, setReady] = useState(false);
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  const pointer = useRef({ x: 0, y: 0 });
  const use3d = webgl && !reducedT && !lost;
  useLayoutEffect(() => {
    const el = card.current;
    if (!el) return;
    const m = () => setBox({ w: el.offsetWidth, h: el.offsetHeight });
    m();
    const ro = new ResizeObserver(m);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div
      ref={wrap}
      className={cx("lk-gcard", className)}
      style={{ padding: inset }}
      data-mode={use3d && ready ? "3d" : "fallback"}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse") return;
        const r = e.currentTarget.getBoundingClientRect();
        pointer.current = { x: (e.clientX - r.left) / r.width - 0.5, y: (e.clientY - r.top) / r.height - 0.5 };
        invalidateAll();
      }}
      onPointerLeave={() => {
        pointer.current = { x: 0, y: 0 };
        invalidateAll();
      }}
    >
      {use3d && box && (
        <Canvas className="lk-gcard__canvas" aria-hidden="true" dpr={[1, cappedDpr(isLowPower() ? 1.5 : 2)]} gl={{ antialias: true, alpha: true }} frameloop={visible ? "demand" : "never"} onCreated={onLost(setLost)}>
          <PixelPerspective fov={28} />
          <StudioEnvironment intensity={0.6} />
          <ambientLight intensity={0.7} />
          <Orbs w={box.w + inset * 2} h={box.h + inset * 2} />
          <Slab w={box.w} h={box.h} pointer={pointer} reduced={reduced} onReady={() => setReady(true)} />
        </Canvas>
      )}
      <div ref={card} className="lk-gcard__content">
        {children}
      </div>
    </div>
  );
}

function Orbs({ w, h }: { w: number; h: number }) {
  const orbs = useMemo(
    () => [
      { x: -0.32, y: 0.3, r: 0.26, c: "#0a84ff" },
      { x: 0.34, y: -0.22, r: 0.3, c: "#bf5af2" },
      { x: 0.1, y: 0.42, r: 0.16, c: "#30d158" },
      { x: -0.2, y: -0.38, r: 0.18, c: "#ff9f0a" },
    ],
    [],
  );
  return (
    <group position={[0, 0, -80]}>
      {orbs.map((o, i) => (
        <mesh key={i} position={[o.x * w, o.y * h, 0]}>
          <sphereGeometry args={[o.r * Math.min(w, h), 48, 32]} />
          <meshBasicMaterial color={o.c} />
        </mesh>
      ))}
    </group>
  );
}

function Slab({ w, h, pointer, reduced, onReady }: { w: number; h: number; pointer: React.MutableRefObject<{ x: number; y: number }>; reduced: boolean; onReady: () => void }) {
  const ref = useRef<Group>(null);
  const invalidate = useThree((s) => s.invalidate);
  const geo = useMemo(() => roundedSlab(w, h, 26, 16, 5), [w, h]);
  useEffect(() => () => geo.dispose(), [geo]);
  const rx = useRef<SpringState>({ value: 0, velocity: 0 });
  const ry = useRef<SpringState>({ value: 0, velocity: 0 });
  const rise = useRef<SpringState>({ value: reduced ? 1 : 0, velocity: 0 });
  const first = useRef(true);
  useFrame((_, dt) => {
    if (first.current) {
      first.current = false;
      onReady();
    }
    const p = pointer.current;
    const a = stepSpring(rx.current, reduced ? 0 : p.y * 0.12, { stiffness: 140, damping: 20, mass: 1 }, dt);
    const b = stepSpring(ry.current, reduced ? 0 : p.x * 0.16, { stiffness: 140, damping: 20, mass: 1 }, dt);
    const c = stepSpring(rise.current, 1, { stiffness: 90, damping: 16, mass: 1 }, dt);
    const g = ref.current;
    if (g) {
      g.rotation.x = rx.current.value;
      g.rotation.y = ry.current.value;
      const k = rise.current.value;
      g.position.z = -60 * (1 - k);
      g.scale.setScalar(0.94 + 0.06 * k);
    }
    if (a || b || c) invalidate();
  });
  return (
    <group ref={ref}>
      <mesh geometry={geo}>
        <meshPhysicalMaterial transmission={1} thickness={30} roughness={0.38} ior={1.3} color={new Color("#ffffff")} specularIntensity={0.5} clearcoat={0.6} clearcoatRoughness={0.3} envMapIntensity={0.5} />
      </mesh>
    </group>
  );
}

/** Rounded-rectangle glass slab with a bevelled rim. */
function roundedSlab(w: number, h: number, r: number, depth: number, bevel: number) {
  const b = Math.min(bevel, depth / 2, r - 1);
  const g = new ExtrudeGeometry(roundedRectShape(w - b * 2, h - b * 2, r - b), {
    depth: Math.max(0.01, depth - b * 2),
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 6,
    curveSegments: 12,
  });
  g.translate(0, 0, -(depth - b * 2) / 2);
  return g;
}

/* ================================================================== cart drop */

export interface CartDrop3DProps {
  count: number;
  /** Change `id` to drop `image` into the bag. */
  drop?: { id: number; image: string } | null;
  onClick?: () => void;
  label?: string;
  /** Canvas size (px). */
  size?: number;
  className?: string;
}

const GRAV = 1600;

/**
 * A soft ceramic shopping bag that catches what you add: the product falls in from
 * above, the bag gives one squash, and the count pops. The whole thing is one DOM
 * button ("Bag, 3 items"). Reduced motion: the count changes without the fall.
 * No WebGL: a flat bag icon with the same count.
 */
export function CartDrop3D({ count, drop, onClick, label = "Bag", size = 200, className }: CartDrop3DProps) {
  const webgl = useWebGL();
  const reduced = useReducedMotion();
  const wrap = useRef<HTMLButtonElement>(null);
  const visible = useVisible(wrap);
  const [lost, setLost] = useState(false);
  const use3d = webgl && !lost;
  const [bump, setBump] = useState(0);
  const prev = useRef(count);
  useEffect(() => {
    if (count > prev.current) setBump((b) => b + 1);
    prev.current = count;
  }, [count]);
  return (
    <button ref={wrap} type="button" className={cx("lk-cdrop", className)} style={{ width: size, height: size * 1.25 }} onClick={onClick} aria-label={`${label}, ${count} ${count === 1 ? "item" : "items"}`} data-mode={use3d ? "3d" : "fallback"}>
      {use3d ? (
        <Canvas className="lk-cdrop__canvas" aria-hidden="true" dpr={[1, cappedDpr(2)]} gl={{ antialias: true, alpha: true }} frameloop={visible ? "demand" : "never"} onCreated={onLost(setLost)}>
          <PixelPerspective fov={30} />
          <StudioEnvironment intensity={0.9} />
          <ambientLight intensity={0.6} />
          <directionalLight position={[-200, 400, 500]} intensity={1.2} />
          <Bag drop={reduced ? null : drop ?? null} size={size} />
        </Canvas>
      ) : (
        <svg className="lk-cdrop__flat" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5.5 8h13l-.9 11.2a1.9 1.9 0 0 1-1.9 1.8H8.3a1.9 1.9 0 0 1-1.9-1.8zM9 10V7a3 3 0 0 1 6 0v3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
      {count > 0 && (
        <span key={bump} className="lk-cdrop__badge" data-pop={bump > 0 && !reduced ? "" : undefined} aria-hidden="true">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </button>
  );
}

function Bag({ drop, size }: { drop: { id: number; image: string } | null; size: number }) {
  const invalidate = useThree((s) => s.invalidate);
  const body = useRef<Group>(null);
  const item = useRef<Mesh>(null);
  const squash = useRef<SpringState>({ value: 1, velocity: 0 });
  const fall = useRef<{ id: number; t0: number; landed: boolean } | null>(null);
  const W = size * 0.5;
  const H = size * 0.52;
  const D = size * 0.3;
  const rim = -size * 0.12 + H / 2;
  const tex = useTextures(drop ? [drop.image] : []);
  const itemGeo = useMemo(() => new PlaneGeometry(size * 0.3, size * 0.3), [size]);
  const itemMat = useMemo(() => new MeshBasicMaterial({ transparent: true, side: DoubleSide, toneMapped: false }), []);
  useEffect(() => () => (itemGeo.dispose(), itemMat.dispose()), [itemGeo, itemMat]);
  useEffect(() => {
    itemMat.map = tex?.[0] ?? null;
    itemMat.needsUpdate = true;
  }, [tex, itemMat]);
  useEffect(() => {
    if (!drop) return;
    fall.current = { id: drop.id, t0: performance.now(), landed: false };
    invalidate();
  }, [drop?.id, invalidate]); // eslint-disable-line react-hooks/exhaustive-deps
  useFrame((_, dt) => {
    const f = fall.current;
    const it = item.current;
    let moving = false;
    if (f && it) {
      const t = (performance.now() - f.t0) / 1000;
      const y0 = size * 0.62;
      const y = y0 - 0.5 * GRAV * t * t;
      it.visible = y > rim - size * 0.18;
      it.position.set(Math.sin(t * 9) * 4, y, 0);
      it.rotation.z = t * 2.4;
      it.rotation.x = -0.3;
      const s = y < rim + 30 ? Math.max(0.5, 1 - (rim + 30 - y) / 120) : 1;
      it.scale.setScalar(s);
      if (!f.landed && y < rim) {
        f.landed = true;
        squash.current.velocity = -6; // a single soft squash
      }
      moving = it.visible || !f.landed;
      if (!it.visible && f.landed) fall.current = null;
    } else if (it) it.visible = false;
    const m = stepSpring(squash.current, 1, { stiffness: 380, damping: 14, mass: 1 }, dt);
    if (body.current) {
      const k = squash.current.value;
      body.current.scale.set(2 - k, k, 2 - k);
    }
    if (moving || m) invalidate();
  });
  return (
    <>
      <group position={[0, -size * 0.12, 0]} rotation={[0.32, -0.42, 0]}>
      <group ref={body}>
        <RoundedBox args={[W, H, D]} radius={Math.min(10, D / 3)} smoothness={4}>
          <meshPhysicalMaterial color="#f4efe8" roughness={0.55} clearcoat={0.35} clearcoatRoughness={0.4} />
        </RoundedBox>
        {/* opening */}
        <mesh position={[0, H / 2 + 0.6, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[W - 12, D - 10]} />
          <meshStandardMaterial color="#3a332c" roughness={0.9} />
        </mesh>
        {/* handles */}
        {[1, -1].map((z) => (
          <mesh key={z} position={[0, H / 2, (z * D) / 3.2]}>
            <torusGeometry args={[W * 0.22, 3.2, 12, 40, Math.PI]} />
            <meshPhysicalMaterial color="#c9b59a" roughness={0.5} />
          </mesh>
        ))}
      </group>
      </group>
      <mesh ref={item} geometry={itemGeo} material={itemMat} visible={false} />
      <ContactShadows position={[0, -size * 0.12 - H / 2 - 2, 0]} scale={W * 2.2} blur={2.4} opacity={0.3} far={H} resolution={256} frames={1} />
    </>
  );
}
