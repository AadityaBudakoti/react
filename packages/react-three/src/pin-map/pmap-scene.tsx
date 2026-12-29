/** WebGL scene for PinMap3D. A separate chunk: apps without WebGL never download it. */
import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Color, ExtrudeGeometry, Group, LatheGeometry, type Material, MeshBasicMaterial, MeshStandardMaterial, Path, SRGBColorSpace, Shape, SphereGeometry, Vector2, type Mesh } from "three";
import { cappedDpr } from "@aadi-ui/core";
import { isLowPower } from "../showpieces/shared";
import { useDisposable } from "../useDisposable";
import type { PinMapBus } from "./PinMap3D";
import type { Flat, XY } from "./pmap-geo";

interface Props { bus: MutableRefObject<PinMapBus>; geo: Flat[]; shade: number[]; pins: { id: string; at: XY; area: number }[]; zoom: number; colors: { low: string; high: string; none: string; pin: string }; onReady: () => void; onLost: () => void }
const path = <T extends Path>(p: T, r: XY[]) => { r.forEach((q, i) => (i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1]))); return p; };

function Land({ bus, geo, shade, pins, zoom, colors, onReady }: Omit<Props, "onLost">) {
  const world = useRef<Group>(null), blocks = useRef<(Mesh | null)[]>([]), stuck = useRef<(Group | null)[]>([]), told = useRef(false);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => { const b = bus.current; b.invalidate = invalidate; invalidate(); return () => { b.invalidate = null; }; }, [bus, invalidate]);
  const geos = useMemo(() => geo.map((a) => new ExtrudeGeometry(a.polys.map((p) => { const s = path(new Shape(), p[0]!); s.holes = p.slice(1).map((h) => path(new Path(), h)); return s; }), { depth: 1, bevelEnabled: false })), [geo]);
  useEffect(() => () => geos.forEach((g) => g.dispose()), [geos]);
  const mats = useMemo(() => geo.map(() => [new MeshBasicMaterial(), new MeshStandardMaterial({ roughness: 0.7, metalness: 0 })] as const), [geo]);
  useEffect(() => () => mats.forEach((m) => m.forEach((x) => x.dispose())), [mats]);
  const tone = shade.map((s) => s.toFixed(3)).join();
  useEffect(() => { // Tops are unlit, so a shade means the same on every screen and matches the flat version. Only the walls take light.
    const rgb = (c: string) => new Color(c).getRGB({ r: 0, g: 0, b: 0 }, SRGBColorSpace), lo = rgb(colors.low), hi = rgb(colors.high), no = rgb(colors.none), at = (k: "r" | "g" | "b", t: number) => lo[k] + (hi[k] - lo[k]) * t;
    mats.forEach(([top, side], i) => { const t = shade[i]!; if (t < 0) top.color.setRGB(no.r, no.g, no.b, SRGBColorSpace); else top.color.setRGB(at("r", t), at("g", t), at("b", t), SRGBColorSpace); side.color.copy(top.color).multiplyScalar(0.72); });
    invalidate(); }, [mats, tone, colors.low, colors.high, colors.none, invalidate]); // eslint-disable-line react-hooks/exhaustive-deps
  const stem = useDisposable(() => new LatheGeometry([[0, 0], [0.7, 3], [3, 9], [7.6, 16.5], [9.9, 21], [10.8, 25], [9.9, 29.4], [7.2, 33], [3.6, 35], [0, 35.6]].map(([x, y]) => new Vector2(x, y)), 28), []);
  const bead = useDisposable(() => new SphereGeometry(4.6, 20, 16), []);
  const red = useDisposable(() => new MeshStandardMaterial({ roughness: 0.35, metalness: 0, depthTest: false }), []), white = useDisposable(() => new MeshStandardMaterial({ color: "#fff", roughness: 0.5, depthTest: false }), []);
  useEffect(() => { red.color.set(colors.pin); invalidate(); }, [red, colors.pin, invalidate]);
  useEffect(invalidate, [pins, zoom, invalidate]);

  useFrame(() => {
    const b = bus.current;
    if (!world.current) return;
    world.current.rotation.set(b.view.pitch - Math.PI / 2, 0, b.view.yaw);
    blocks.current.forEach((m, i) => m?.scale.set(1, 1, Math.max(0.001, b.heights[i] ?? 0.01)));
    // Pins always stand upright on the screen and in front, so none gets lost behind a tall area.
    world.current.updateMatrix();
    pins.forEach((p, i) => { const g = stuck.current[i]; if (!g) return; g.position.set(p.at[0] * zoom, p.at[1] * zoom, (p.area < 0 ? 0 : b.heights[p.area] ?? 0) * zoom); g.quaternion.copy(world.current!.quaternion).invert(); });
    if (!told.current) { told.current = true; requestAnimationFrame(onReady); }
  });
  return (
    <>
      <ambientLight intensity={1.5} />
      <directionalLight position={[-300, 620, 700]} intensity={2.1} />
      <group ref={world}>
        <group scale={zoom}>
          {geos.map((g, i) => <mesh key={i} ref={(m) => { blocks.current[i] = m; }} geometry={g} material={mats[i] as unknown as Material[]} />)}
        </group>
        {pins.map((p, i) => <group key={p.id} ref={(g) => { stuck.current[i] = g; }}><mesh geometry={stem} material={red} renderOrder={10} /><mesh geometry={bead} material={white} position={[0, 24.6, 8.4]} renderOrder={11} /></group>)}
      </group>
    </>
  );
}

export default function PinMapScene({ onLost, ...p }: Props) {
  return (
    <Canvas orthographic camera={{ position: [0, 0, 1500], near: 1, far: 4000, zoom: 1 }} frameloop="demand" dpr={[1, cappedDpr(isLowPower() ? 1.5 : 2)]} gl={{ alpha: true, antialias: true, powerPreference: "low-power" }} flat
      onCreated={({ gl }) => gl.domElement.addEventListener("webglcontextlost", (e) => { e.preventDefault(); onLost(); })}>
      <Land {...p} />
    </Canvas>
  );
}
