/** WebGL scenes for Dice3D and CoinFlip3D. A separate chunk: apps without WebGL never download it. */
import { useEffect, useMemo, useRef, type MutableRefObject, type ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { CanvasTexture, CircleGeometry, CylinderGeometry, Euler, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry, Quaternion, RepeatWrapping, SRGBColorSpace, TorusGeometry, Vector3, type Group, type Mesh } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { cappedDpr } from "@aadi-ui/core";
import { PixelPerspective, StudioEnvironment, isLowPower } from "../showpieces/shared";
import { useDisposable } from "../useDisposable";
import { bounce, settle } from "./fair";
import type { TossBus } from "./useToss";

interface Shell { bus: MutableRefObject<TossBus>; visible: boolean; onReady: () => void; onLost: () => void }
function Stage({ visible, onLost, children }: { visible: boolean; onLost: () => void; children: ReactNode }) {
  return (
    <Canvas frameloop={visible ? "demand" : "never"} dpr={[1, cappedDpr(isLowPower() ? 1.5 : 2)]} gl={{ alpha: true, antialias: true, powerPreference: "low-power" }} onCreated={({ gl }) => gl.domElement.addEventListener("webglcontextlost", (e) => { e.preventDefault(); onLost(); })}>
      <PixelPerspective fov={24} />
      <StudioEnvironment intensity={0.85} />
      <directionalLight position={[-240, 520, 420]} intensity={1.6} />
      {children}
    </Canvas>
  );
}
function useBus(bus: MutableRefObject<TossBus>, visible: boolean) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => { const b = bus.current; b.invalidate = invalidate; invalidate(); return () => { b.invalidate = null; }; }, [bus, invalidate, visible]);
  return invalidate;
}
/** Soft contact shadow, drawn once. */
function useShadow() {
  const tex = useDisposable(() => { const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d")!, r = g.createRadialGradient(64, 64, 8, 64, 64, 64); r.addColorStop(0, "rgba(0,0,0,0.55)"); r.addColorStop(0.45, "rgba(0,0,0,0.26)"); r.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new CanvasTexture(c); }, []);
  return tex;
}

/* ---------------------------------------------------------------- dice */
const COL = { white: ["#fbfbfd", "#1d1d1f"], red: ["#d3202a", "#ffffff"], blue: ["#1766d6", "#ffffff"], black: ["#232326", "#ffffff"] } as const;
// RoundedBoxGeometry's groups: +x, -x, +y, -y, +z, -z. Opposite faces add up to seven.
const FACE = [3, 4, 1, 6, 2, 5];
const SPOTS: Record<number, [number, number][]> = { 1: [[0, 0]], 2: [[-1, 1], [1, -1]], 3: [[-1, 1], [0, 0], [1, -1]], 4: [[-1, 1], [1, 1], [-1, -1], [1, -1]], 5: [[-1, 1], [1, 1], [0, 0], [-1, -1], [1, -1]], 6: [[-1, 1], [-1, 0], [-1, -1], [1, 1], [1, 0], [1, -1]] };
/** Rotation that brings a face to the top. */
const UP: Record<number, Euler> = { 1: new Euler(0, 0, 0), 6: new Euler(Math.PI, 0, 0), 2: new Euler(-Math.PI / 2, 0, 0), 5: new Euler(Math.PI / 2, 0, 0), 3: new Euler(0, 0, Math.PI / 2), 4: new Euler(0, 0, -Math.PI / 2) };
const Y = new Vector3(0, 1, 0), spin = new Quaternion(), yaw = new Quaternion(), qa = new Quaternion(), qb = new Quaternion(), axis = new Vector3(), v = new Vector3();
const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

function Dice({ bus, n, size, color, ms, visible, onReady }: Omit<Shell, "onLost"> & { n: number; size: number; color: keyof typeof COL; ms: number }) {
  const invalidate = useBus(bus, visible), dice = useRef<(Mesh | null)[]>([]), shade = useRef<(Mesh | null)[]>([]), told = useRef(false);
  const yaws = useRef<{ seed: number; a: number[]; b: number[] }>({ seed: 1, a: [], b: [] });
  const geo = useDisposable(() => new RoundedBoxGeometry(1, 1, 1, 6, 0.13), []);
  const [body, ink] = COL[color];
  const mats = useMemo(() => FACE.map((f) => {
    const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d")!;
    g.fillStyle = body; g.fillRect(0, 0, 256, 256);
    for (const [x, y] of SPOTS[f]!) { const cx = 128 + x * 60, cy = 128 - y * 60, r = f === 1 ? 31 : 23, k = g.createRadialGradient(cx, cy - r * 0.35, r * 0.2, cx, cy, r); k.addColorStop(0, ink); k.addColorStop(0.86, ink); k.addColorStop(1, `${ink}00`); g.fillStyle = k; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); }
    const map = new CanvasTexture(c); map.colorSpace = SRGBColorSpace; map.anisotropy = 8;
    return new MeshPhysicalMaterial({ map, roughness: 0.45, clearcoat: 0.22, clearcoatRoughness: 0.3 });
  }), [body, ink]);
  useEffect(() => { invalidate(); return () => mats.forEach((m) => { m.map?.dispose(); m.dispose(); }); }, [mats, invalidate]);
  const tex = useShadow(), plane = useDisposable(() => new PlaneGeometry(1, 1), []);
  const shadows = useMemo(() => Array.from({ length: n }, () => new MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false })), [n, tex]);
  useEffect(() => { invalidate(); return () => shadows.forEach((m) => m.dispose()); }, [shadows, size, invalidate]);

  useFrame(({ size: view }) => {
    const b = bus.current, now = performance.now(), Yw = yaws.current;
    if (Yw.seed !== b.seed || Yw.b.length < n) { Yw.a = Array.from({ length: n }, (_, i) => Yw.b[i] ?? (rnd(i + 5) - 0.5) * 0.7); Yw.b = b.start < 0 && Yw.seed === b.seed ? Yw.a : Array.from({ length: n }, (_, i) => (rnd(b.seed + i * 7) - 0.5) * 0.9); Yw.seed = b.seed; }
    let moving = false;
    for (let i = 0; i < n; i++) {
      const m = dice.current[i], sh = shade.current[i];
      if (!m || !sh) continue;
      const t = b.start < 0 ? 1 : Math.max(0, Math.min(1, (now - b.start - i * 55) / (ms - 60))), k = settle(t), h = bounce(t);
      if (t < 1) moving = true;
      qa.setFromEuler(UP[b.from[i] ?? 1]!).premultiply(yaw.setFromAxisAngle(Y, Yw.a[i]!));
      qb.setFromEuler(UP[b.to[i] ?? 1]!).premultiply(yaw.setFromAxisAngle(Y, Yw.b[i]!));
      axis.set(rnd(b.seed + i) - 0.5, 0.25, rnd(b.seed + i * 3 + 1) - 0.5).normalize();
      m.quaternion.slerpQuaternions(qa, qb, k).premultiply(spin.setFromAxisAngle(axis, Math.PI * 2 * (2 + (i % 2)) * k));
      // Half the cube's height at this angle: a corner touches the table instead of sinking through it.
      let half = 0;
      for (const e of [0, 1, 2]) half += Math.abs(v.set(e === 0 ? 1 : 0, e === 1 ? 1 : 0, e === 2 ? 1 : 0).applyQuaternion(m.quaternion).y);
      const x = (i - (n - 1) / 2) * size * 1.5, z = (i % 2 ? -0.14 : 0.14) * size * (n > 1 ? 1 : 0), lift = h * Math.min(view.height * 0.4, size * 1.7);
      m.position.set(x, (half * size * 0.97) / 2 + lift, z);
      sh.position.set(x, 0.5, z); sh.scale.setScalar(size * (1.55 + h * 0.8)); (sh.material as MeshBasicMaterial).opacity = 1 - h * 0.72;
    }
    if (moving) invalidate();
    if (!told.current) { told.current = true; requestAnimationFrame(onReady); }
  });
  return (
    <group rotation={[0.72, 0, 0]} position={[0, -size * 0.5, 0]}>
      {Array.from({ length: n }, (_, i) => <group key={i}><mesh ref={(m) => { shade.current[i] = m; }} geometry={plane} material={shadows[i]} rotation={[-Math.PI / 2, 0, 0]} /><mesh ref={(m) => { dice.current[i] = m; }} geometry={geo} material={mats} scale={size} /></group>)}
    </group>
  );
}
export function DiceScene({ visible, onLost, ...p }: Shell & { n: number; size: number; color: keyof typeof COL; ms: number }) {
  return <Stage visible={visible} onLost={onLost}><Dice visible={visible} {...p} /></Stage>;
}

/* ---------------------------------------------------------------- coin */
const METAL = { gold: ["#e9a51a", "#7a4c04"], silver: ["#d3d8de", "#59626d"], copper: ["#d98a5b", "#70371a"] } as const;
function faceTexture(mark: string, [light, dark]: readonly [string, string]) {
  const c = document.createElement("canvas"); c.width = c.height = 512; const g = c.getContext("2d")!;
  g.fillStyle = light; g.fillRect(0, 0, 512, 512);
  g.fillStyle = dark; g.globalAlpha = 0.55;
  for (let i = 0; i < 60; i++) { const a = (i / 60) * Math.PI * 2; g.beginPath(); g.arc(256 + Math.cos(a) * 212, 256 + Math.sin(a) * 212, 5, 0, 7); g.fill(); }
  g.globalAlpha = 1; g.textAlign = "center"; g.textBaseline = "alphabetic";
  let px = 290; const font = () => { g.font = `700 ${px}px ui-rounded, system-ui, -apple-system, "Noto Sans Devanagari", sans-serif`; };
  font(); while (px > 60 && g.measureText(mark).width > 330) { px -= 10; font(); }
  const m = g.measureText(mark), y = 256 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
  g.fillStyle = "rgba(255,255,255,0.6)"; g.fillText(mark, 256, y + 5); g.fillStyle = dark; g.fillText(mark, 256, y);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8;
  return t;
}
function Coin({ bus, size, marks, metal, ms, height, visible, onReady }: Omit<Shell, "onLost"> & { size: number; marks: [string, string]; metal: keyof typeof METAL; ms: number; height: number }) {
  const invalidate = useBus(bus, visible), coin = useRef<Group>(null), shadow = useRef<Mesh>(null), told = useRef(false);
  const rim = useDisposable(() => new CylinderGeometry(0.5, 0.5, 0.075, 96, 1, true).rotateX(Math.PI / 2), []), disc = useDisposable(() => new CircleGeometry(0.478, 96), []), lip = useDisposable(() => new TorusGeometry(0.484, 0.016, 10, 96), []);
  const [a, b2] = METAL[metal];
  const mats = useMemo(() => {
    const face = marks.map((m) => new MeshStandardMaterial({ map: faceTexture(m, [a, b2]), metalness: 0.55, roughness: 0.34 }));
    const c = document.createElement("canvas"); c.width = 8; c.height = 1; const g = c.getContext("2d")!; g.fillStyle = a; g.fillRect(0, 0, 8, 1); g.fillStyle = b2; g.fillRect(0, 0, 3, 1);
    const ridge = new CanvasTexture(c); ridge.colorSpace = SRGBColorSpace; ridge.wrapS = RepeatWrapping; ridge.repeat.set(120, 1);
    return { face, side: new MeshStandardMaterial({ map: ridge, metalness: 0.6, roughness: 0.4 }), lip: new MeshStandardMaterial({ color: a, metalness: 0.8, roughness: 0.25 }) };
  }, [marks, a, b2]);
  useEffect(() => { invalidate(); return () => { for (const m of [...mats.face, mats.side, mats.lip]) { m.map?.dispose(); m.dispose(); } }; }, [mats, invalidate]);
  const tex = useShadow(), plane = useDisposable(() => new PlaneGeometry(1, 1), []), dark = useDisposable(() => new MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }), [tex]);
  useEffect(invalidate, [size, height, invalidate]);
  useFrame(() => {
    const b = bus.current, t = b.start < 0 ? 1 : Math.max(0, Math.min(1, (performance.now() - b.start) / ms)), k = settle(t), h = bounce(t);
    if (!coin.current || !shadow.current) return;
    const from = b.from[0]! * Math.PI, to = b.to[0]! * Math.PI + Math.PI * 8;
    coin.current.rotation.set((b.start < 0 ? b.to[0]! * Math.PI : from + (to - from) * k) - 0.16, 0.22 * (1 - Math.sin(Math.PI * t) * 0.6), 0);
    coin.current.position.y = height * 0.04 + h * height * 0.2; coin.current.scale.setScalar(size * (1 + h * 0.08));
    shadow.current.scale.set(size * (0.95 - h * 0.3), size * (0.17 - h * 0.05), 1); (shadow.current.material as MeshBasicMaterial).opacity = 0.75 - h * 0.45;
    if (t < 1) invalidate();
    if (!told.current) { told.current = true; requestAnimationFrame(onReady); }
  });
  return (
    <>
      <mesh ref={shadow} geometry={plane} material={dark} position={[0, height * 0.04 - size * 0.6, -size * 0.3]} />
      <group ref={coin}>
        <mesh geometry={rim} material={mats.side} />
        {[0, 1].map((i) => <group key={i} rotation={[i * Math.PI, 0, 0]}><mesh geometry={disc} material={mats.face[i]} position={[0, 0, 0.034]} /><mesh geometry={lip} material={mats.lip} position={[0, 0, 0.034]} /></group>)}
      </group>
    </>
  );
}
export function CoinScene({ visible, onLost, ...p }: Shell & { size: number; marks: [string, string]; metal: keyof typeof METAL; ms: number; height: number }) {
  return <Stage visible={visible} onLost={onLost}><Coin visible={visible} {...p} /></Stage>;
}
