/** WebGL scene for Globe3D. A separate chunk: apps without WebGL never download it. */
import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, ShaderMaterial, SphereGeometry, TubeGeometry, Vector3, type Group } from "three";
import { cappedDpr } from "@aadi-ui/core";
import { isLowPower } from "../showpieces/shared";
import { useDisposable } from "../useDisposable";
import type { GlobeBus } from "./Globe3D";
import { landDots, type V3 } from "./geo";

interface Props { bus: MutableRefObject<GlobeBus>; R: number; arcs: { from: string; to: string; pts: V3[] }[]; dots: string; sea: string; ink: string; pulse: boolean; onReady: () => void; onLost: () => void }

const END = "\n#include <colorspace_fragment>\n}";
function Ball({ bus, R, arcs, dots, sea, ink, pulse, onReady }: Omit<Props, "onLost">) {
  const group = useRef<Group>(null), told = useRef(false);
  const invalidate = useThree((s) => s.invalidate), dpr = useThree((s) => s.viewport.dpr);
  useEffect(() => { const b = bus.current; b.invalidate = invalidate; invalidate(); return () => { b.invalidate = null; }; }, [bus, invalidate]);

  const ballGeo = useDisposable(() => new SphereGeometry(1, 64, 48), []);
  const ballMat = useDisposable(() => new ShaderMaterial({ uniforms: { c: { value: new Color() } }, vertexShader: "varying vec3 n; void main() { n = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: `uniform vec3 c; varying vec3 n; void main() { float l = dot(normalize(n), normalize(vec3(-0.45, 0.6, 0.66))); vec3 k = mix(c * 0.8, c * 1.04, smoothstep(-0.5, 0.95, l)); k = mix(k, vec3(1.0), 0.5 * pow(1.0 - max(n.z, 0.0), 4.0) * smoothstep(-0.1, 0.9, l)); gl_FragColor = vec4(k, 1.0);${END}` }), []);
  const dotGeo = useDisposable(() => { const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(landDots(), 3)); return g; }, []);
  const dotMat = useDisposable(() => new ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { c: { value: new Color() }, s: { value: 3 } }, vertexShader: "uniform float s; varying float z; void main() { z = normalize(normalMatrix * position).z; gl_Position = projectionMatrix * modelViewMatrix * vec4(position * 1.002, 1.0); gl_PointSize = s * (0.55 + 0.45 * max(z, 0.0)); }", fragmentShader: `uniform vec3 c; varying float z; void main() { float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.34, d) * smoothstep(0.02, 0.3, z); if (a < 0.02) discard; gl_FragColor = vec4(c, a);${END}` }), []);
  const arcMat = useDisposable(() => new ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { c: { value: new Color() }, t: { value: 0 }, on: { value: 0 } }, vertexShader: "attribute float o; varying float u; varying float k; void main() { u = uv.x; k = o; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: `uniform vec3 c; uniform float t, on; varying float u, k; void main() { float h = fract(t * 0.32 + k) * 1.5 - 0.1; float w = smoothstep(h - 0.34, h, u) * step(u, h); float ends = smoothstep(0.0, 0.05, u) * smoothstep(1.0, 0.95, u); gl_FragColor = vec4(mix(c, vec3(1.0), 0.35 * w * on), mix(0.95, 0.38 + 0.62 * w, on) * mix(1.0, ends, 0.6));${END}` }), []);
  const tubes = useMemo(() => arcs.map((a, i) => {
    const g = new TubeGeometry(new CatmullRomCurve3(a.pts.map((p) => new Vector3(...p))), 48, 1.15 / Math.max(80, R), 6);
    g.setAttribute("o", new BufferAttribute(new Float32Array(g.attributes.position!.count).fill((i * 0.37) % 1), 1));
    return g;
  }), [arcs, R]);
  useEffect(() => () => tubes.forEach((g) => g.dispose()), [tubes]);
  useEffect(() => { ballMat.uniforms.c!.value.set(sea); dotMat.uniforms.c!.value.set(dots); arcMat.uniforms.c!.value.set(ink); arcMat.uniforms.on!.value = pulse ? 1 : 0; invalidate(); }, [sea, dots, ink, pulse, ballMat, dotMat, arcMat, invalidate]);
  useEffect(() => { dotMat.uniforms.s!.value = Math.max(2, (R / 62) * dpr); invalidate(); }, [R, dpr, dotMat, invalidate]);

  useFrame(() => {
    const b = bus.current;
    group.current?.rotation.set((b.lat * Math.PI) / 180, (-b.lng * Math.PI) / 180, 0);
    arcMat.uniforms.t!.value = b.time;
    if (!told.current) { told.current = true; requestAnimationFrame(onReady); }
  });
  return (
    <group ref={group} scale={R}>
      <mesh geometry={ballGeo} material={ballMat} />
      <points geometry={dotGeo} material={dotMat} frustumCulled={false} />
      {tubes.map((g, i) => <mesh key={i} geometry={g} material={arcMat} frustumCulled={false} />)}
    </group>
  );
}

export default function GlobeScene({ onLost, ...p }: Props) {
  return (
    <Canvas orthographic camera={{ position: [0, 0, 1000], near: 1, far: 3000, zoom: 1 }} frameloop="demand" dpr={[1, cappedDpr(isLowPower() ? 1.5 : 2)]} gl={{ alpha: true, antialias: true, powerPreference: "low-power" }} flat
      onCreated={({ gl }) => gl.domElement.addEventListener("webglcontextlost", (e) => { e.preventDefault(); onLost(); })}>
      <Ball {...p} />
    </Canvas>
  );
}
